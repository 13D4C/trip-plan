mod banner;
mod live;

use axum::{
    Json, Router,
    extract::{DefaultBodyLimit, Path, State},
    http::StatusCode,
    response::{IntoResponse, Response},
    routing::{get, post, put},
};
use deadpool_postgres::{Manager, Pool};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use tokio_postgres::{NoTls, Row};
use url::Url;

#[derive(Debug)]
struct ApiError(StatusCode, &'static str);

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        (self.0, Json(json!({"error": self.1}))).into_response()
    }
}

fn database_error(error: impl std::fmt::Display) -> ApiError {
    eprintln!("Database error: {error}");
    ApiError(
        StatusCode::SERVICE_UNAVAILABLE,
        "เชื่อมต่อฐานข้อมูลไม่ได้ กรุณาลองอีกครั้ง",
    )
}

fn invalid(message: &'static str) -> ApiError {
    ApiError(StatusCode::UNPROCESSABLE_ENTITY, message)
}

fn found(count: u64) -> Result<(), ApiError> {
    if count == 0 {
        Err(ApiError(StatusCode::NOT_FOUND, "ไม่พบรายการนี้"))
    } else {
        Ok(())
    }
}

type ApiResult = Result<Json<Value>, ApiError>;

#[derive(Serialize, Deserialize)]
struct Trip {
    title: String,
    destination: String,
}

#[derive(Serialize, Deserialize)]
struct DayInfo {
    hotel: String,
    hotel_url: String,
    breakfast: bool,
    lunch: bool,
    dinner: bool,
}

#[derive(Serialize, Deserialize)]
struct Activity {
    day: i32,
    title: String,
    place: String,
    start: String,
    end: String,
    category: String,
    url: String,
    link_label: String,
}

fn valid_time(value: &str) -> bool {
    let bytes = value.as_bytes();
    bytes.len() == 5
        && bytes[2] == b':'
        && [0, 1, 3, 4].iter().all(|&i| bytes[i].is_ascii_digit())
        && &value[..2] <= "23"
        && &value[3..] <= "59"
}

fn valid_url(value: &str) -> bool {
    value.is_empty()
        || (value.len() <= 2048
            && Url::parse(value)
                .is_ok_and(|url| matches!(url.scheme(), "http" | "https") && url.has_host()))
}

fn required_text(value: &str) -> bool {
    !value.trim().is_empty() && value.chars().count() <= 160
}

impl Activity {
    fn validate(&self) -> Result<(), ApiError> {
        if !(1..=3).contains(&self.day)
            || !required_text(&self.title)
            || self.place.chars().count() > 160
            || self.link_label.chars().count() > 40
        {
            return Err(invalid("กรุณาตรวจสอบชื่อกิจกรรม สถานที่ และวันเดินทาง"));
        }
        if !valid_time(&self.start) || !valid_time(&self.end) || self.end < self.start {
            return Err(invalid("เวลาสิ้นสุดต้องเท่ากับหรือหลังเวลาเริ่ม"));
        }
        if !valid_url(&self.url) {
            return Err(invalid("กรุณาใส่ลิงก์ http หรือ https"));
        }
        if !["travel", "sight", "food", "shop", "stay", "other"].contains(&self.category.as_str()) {
            return Err(invalid("กรุณาเลือกหมวดหมู่กิจกรรม"));
        }
        Ok(())
    }
}

fn activity_json(row: Row) -> Value {
    json!({"id":row.get::<_,i32>("id"),"day":row.get::<_,i32>("day"),
        "title":row.get::<_,String>("title"),"place":row.get::<_,String>("place"),
        "start":row.get::<_,String>("start"),"end":row.get::<_,String>("end"),
        "category":row.get::<_,String>("category"),"url":row.get::<_,String>("url"),"link_label":row.get::<_,String>("link_label")})
}

async fn plan(State(pool): State<Pool>) -> ApiResult {
    let mut client = pool.get().await.map_err(database_error)?;
    let tx = client
        .build_transaction()
        .isolation_level(tokio_postgres::IsolationLevel::RepeatableRead)
        .read_only(true)
        .start()
        .await
        .map_err(database_error)?;
    let trip = tx
        .query_one(
            "SELECT title, destination, banner IS NOT NULL AS custom_banner, banner_revision, banner_x, banner_y FROM trip WHERE id=1",
            &[],
        )
        .await
        .map_err(database_error)?;
    let days: Vec<_> = tx
        .query("SELECT * FROM trip_days ORDER BY day", &[])
        .await
        .map_err(database_error)?
        .into_iter()
        .map(|r| {
            json!({"day":r.get::<_,i32>("day"), "hotel":r.get::<_,String>("hotel"),
            "hotel_url":r.get::<_,String>("hotel_url"),"breakfast":r.get::<_,bool>("breakfast"),
            "lunch":r.get::<_,bool>("lunch"),"dinner":r.get::<_,bool>("dinner")})
        })
        .collect();
    let activities: Vec<_> = tx.query("SELECT *, to_char(start_time,'HH24:MI') AS start, to_char(end_time,'HH24:MI') AS end FROM activities ORDER BY day,start_time,id",&[])
        .await.map_err(database_error)?.into_iter().map(activity_json).collect();
    tx.commit().await.map_err(database_error)?;
    let revision = trip.get::<_, i64>("banner_revision");
    let custom_banner = trip.get::<_, bool>("custom_banner");
    let banner_url = custom_banner.then(|| format!("/api/trip/banner?v={revision}"));
    let fallback = if custom_banner {
        banner::CENTER
    } else {
        banner::DEFAULT_POSITION
    };
    let position = banner::Position {
        x: trip.get::<_, Option<i16>>("banner_x").unwrap_or(fallback.x),
        y: trip.get::<_, Option<i16>>("banner_y").unwrap_or(fallback.y),
    };
    Ok(Json(json!({
        "trip":{"title":trip.get::<_,String>(0),"destination":trip.get::<_,String>(1)},
        "banner_url":banner_url,
        "banner_revision":revision,
        "banner_position":position,
        "days":days,
        "activities":activities
    })))
}

async fn edit_trip(State(pool): State<Pool>, Json(t): Json<Trip>) -> ApiResult {
    if !required_text(&t.title) || !required_text(&t.destination) {
        return Err(invalid("กรุณาระบุชื่อทริปและจุดหมาย"));
    }
    pool.get()
        .await
        .map_err(database_error)?
        .execute(
            "UPDATE trip SET title=$1,destination=$2 WHERE id=1",
            &[&t.title.trim(), &t.destination.trim()],
        )
        .await
        .map_err(database_error)?;
    Ok(Json(json!({})))
}

async fn edit_day(
    State(pool): State<Pool>,
    Path(day): Path<i32>,
    Json(d): Json<DayInfo>,
) -> ApiResult {
    if d.hotel.chars().count() > 160
        || !valid_url(&d.hotel_url)
        || (d.hotel.trim().is_empty() && !d.hotel_url.is_empty())
    {
        return Err(invalid("กรุณาตรวจสอบชื่อและลิงก์ที่พัก"));
    }
    found(pool.get().await.map_err(database_error)?.execute(
        "UPDATE trip_days SET hotel=$2,hotel_url=$3,breakfast=$4,lunch=$5,dinner=$6 WHERE day=$1",
        &[&day,&d.hotel.trim(),&d.hotel_url,&d.breakfast,&d.lunch,&d.dinner]).await.map_err(database_error)?)?;
    Ok(Json(json!({})))
}

async fn save_activity(pool: Pool, id: Option<i32>, a: Activity) -> ApiResult {
    a.validate()?;
    let client = pool.get().await.map_err(database_error)?;
    let mut params: Vec<&(dyn tokio_postgres::types::ToSql + Sync)> = vec![
        &a.day,
        &a.title,
        &a.place,
        &a.start,
        &a.end,
        &a.category,
        &a.url,
        &a.link_label,
    ];
    let query = match &id {
        Some(id) => {
            params.push(id);
            "UPDATE activities SET day=$1,title=$2,place=$3,start_time=$4::text::time,end_time=$5::text::time,category=$6,url=$7,link_label=$8 WHERE id=$9 RETURNING id"
        }
        None => {
            "INSERT INTO activities (day,title,place,start_time,end_time,category,url,link_label) VALUES ($1,$2,$3,$4::text::time,$5::text::time,$6,$7,$8) RETURNING id"
        }
    };
    let row = client
        .query_opt(query, &params)
        .await
        .map_err(database_error)?
        .ok_or(ApiError(StatusCode::NOT_FOUND, "ไม่พบกิจกรรมนี้"))?;
    Ok(Json(json!({"id":row.get::<_,i32>(0)})))
}

async fn add(State(p): State<Pool>, Json(a): Json<Activity>) -> ApiResult {
    save_activity(p, None, a).await
}
async fn edit(State(p): State<Pool>, Path(id): Path<i32>, Json(a): Json<Activity>) -> ApiResult {
    save_activity(p, Some(id), a).await
}
async fn remove(State(p): State<Pool>, Path(id): Path<i32>) -> ApiResult {
    found(
        p.get()
            .await
            .map_err(database_error)?
            .execute("DELETE FROM activities WHERE id=$1", &[&id])
            .await
            .map_err(database_error)?,
    )?;
    Ok(Json(json!({})))
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let config = std::env::var("DATABASE_URL")?.parse()?;
    let pool = Pool::builder(Manager::new(config, NoTls))
        .max_size(10)
        .build()?;
    let mut connection = pool.get().await?;
    let tx = connection.transaction().await?;
    tx.query_one("SELECT pg_advisory_xact_lock(91357601)", &[])
        .await?;
    tx.batch_execute(include_str!("schema.sql")).await?;
    if tx
        .query_opt("SELECT id FROM trip WHERE id=1", &[])
        .await?
        .is_none()
    {
        tx.batch_execute(include_str!("seed.sql")).await?;
    }
    tx.commit().await?;
    drop(connection);
    let app = Router::new()
        .route("/api/plan", get(plan))
        .route("/api/trip", put(edit_trip))
        .route(
            "/api/trip/banner",
            get(banner::get)
                .put(banner::upload)
                .delete(banner::reset)
                .layer(DefaultBodyLimit::max(banner::MAX_SIZE)),
        )
        .route("/api/trip/banner/position", put(banner::reposition))
        .route("/api/days/{day}", put(edit_day))
        .route("/api/activities", post(add))
        .route("/api/activities/{id}", put(edit).delete(remove))
        .with_state(pool);
    let app = live::with_events(app);
    let listener = tokio::net::TcpListener::bind("0.0.0.0:8000").await?;
    axum::serve(listener, app).await?;
    Ok(())
}
