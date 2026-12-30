use std::io::Cursor;

use axum::{
    Json,
    body::Bytes,
    extract::{Query, State},
    http::{StatusCode, header},
    response::{IntoResponse, Response},
};
use deadpool_postgres::Pool;
use image::{ImageFormat, ImageReader, Limits};
use serde::{Deserialize, Serialize};
use serde_json::json;

use super::{ApiError, ApiResult, database_error, invalid};

pub const MAX_SIZE: usize = 8 * 1024 * 1024;
pub const DEFAULT_POSITION: Position = Position { x: 100, y: 44 };
pub const CENTER: Position = Position { x: 50, y: 50 };

#[derive(Clone, Copy, Deserialize, Serialize)]
pub struct Position {
    pub x: i16,
    pub y: i16,
}

impl Position {
    fn validate(self) -> Result<Self, ApiError> {
        if (0..=100).contains(&self.x) && (0..=100).contains(&self.y) {
            Ok(self)
        } else {
            Err(invalid("ตำแหน่งรูปปกต้องอยู่ระหว่าง 0 ถึง 100"))
        }
    }
}

#[derive(Deserialize)]
pub struct UploadPosition {
    x: Option<i16>,
    y: Option<i16>,
}

#[derive(Deserialize)]
pub struct PositionChange {
    position: Position,
    revision: i64,
}

fn format(bytes: &[u8]) -> Result<ImageFormat, ApiError> {
    match image::guess_format(bytes) {
        Ok(kind @ (ImageFormat::Jpeg | ImageFormat::Png | ImageFormat::WebP)) => Ok(kind),
        _ => Err(invalid("กรุณาเลือกไฟล์ JPG, PNG หรือ WebP")),
    }
}

pub async fn get(State(pool): State<Pool>) -> Result<Response, ApiError> {
    let row = pool
        .get()
        .await
        .map_err(database_error)?
        .query_one("SELECT banner FROM trip WHERE id = 1", &[])
        .await
        .map_err(database_error)?;
    let bytes = row
        .get::<_, Option<Vec<u8>>>(0)
        .ok_or(ApiError(StatusCode::NOT_FOUND, "ยังไม่มีรูปปกที่อัปโหลด"))?;
    let content_type = format(&bytes)?.to_mime_type();
    Ok((
        [
            (header::CONTENT_TYPE, content_type),
            (header::CACHE_CONTROL, "private, no-cache"),
            (header::X_CONTENT_TYPE_OPTIONS, "nosniff"),
        ],
        bytes,
    )
        .into_response())
}

pub async fn upload(
    State(pool): State<Pool>,
    Query(query): Query<UploadPosition>,
    bytes: Bytes,
) -> ApiResult {
    let position = Position {
        x: query.x.unwrap_or(CENTER.x),
        y: query.y.unwrap_or(CENTER.y),
    }
    .validate()?;
    let kind = format(&bytes)?;
    let image = tokio::task::spawn_blocking(move || {
        let mut reader = ImageReader::with_format(Cursor::new(&bytes), kind);
        let mut limits = Limits::default();
        limits.max_image_width = Some(8192);
        limits.max_image_height = Some(8192);
        limits.max_alloc = Some(128 * 1024 * 1024);
        reader.limits(limits);
        reader.decode().map(|_| bytes)
    })
    .await
    .map_err(|_| ApiError(StatusCode::INTERNAL_SERVER_ERROR, "ตรวจสอบไฟล์รูปไม่สำเร็จ"))?
    .map_err(|_| invalid("เปิดไฟล์ไม่ได้ หรือภาพมีขนาดเกิน 8192 พิกเซลต่อด้าน"))?;

    pool.get()
        .await
        .map_err(database_error)?
        .execute(
            "UPDATE trip SET banner = $1, banner_x = $2, banner_y = $3, banner_revision = banner_revision + 1 WHERE id = 1",
            &[&&image[..], &position.x, &position.y],
        )
        .await
        .map_err(database_error)?;
    Ok(Json(json!({})))
}

pub async fn reposition(State(pool): State<Pool>, Json(change): Json<PositionChange>) -> ApiResult {
    let position = change.position.validate()?;
    let count = pool
        .get()
        .await
        .map_err(database_error)?
        .execute(
            "UPDATE trip SET banner_x = $1, banner_y = $2 WHERE id = 1 AND banner_revision = $3",
            &[&position.x, &position.y, &change.revision],
        )
        .await
        .map_err(database_error)?;
    if count == 0 {
        return Err(ApiError(
            StatusCode::CONFLICT,
            "รูปปกถูกเปลี่ยนแล้ว กรุณาเปิดหน้าแก้ไขใหม่",
        ));
    }
    Ok(Json(json!({})))
}

pub async fn reset(State(pool): State<Pool>) -> ApiResult {
    pool.get()
        .await
        .map_err(database_error)?
        .execute(
            "UPDATE trip SET banner = NULL, banner_x = NULL, banner_y = NULL, banner_revision = banner_revision + 1 WHERE id = 1",
            &[],
        )
        .await
        .map_err(database_error)?;
    Ok(Json(json!({})))
}
