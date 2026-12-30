use std::{convert::Infallible, time::Duration};

use axum::{
    Router,
    extract::{Request, State},
    http::Method,
    middleware::{self, Next},
    response::{
        Response, Sse,
        sse::{Event, KeepAlive},
    },
    routing::get,
};
use futures_util::{Stream, stream};
use tokio::sync::watch;

type Updates = watch::Sender<u64>;

pub fn with_events(app: Router) -> Router {
    let (updates, _) = watch::channel(0);
    app.route("/api/events", get(events).with_state(updates.clone()))
        .layer(middleware::from_fn_with_state(updates, publish))
}

async fn publish(State(updates): State<Updates>, request: Request, next: Next) -> Response {
    let mutation = matches!(
        *request.method(),
        Method::POST | Method::PUT | Method::DELETE
    );
    let response = next.run(request).await;
    if mutation && response.status().is_success() {
        updates.send_modify(|revision| *revision = revision.wrapping_add(1));
    }
    response
}

async fn events(
    State(updates): State<Updates>,
) -> Sse<impl Stream<Item = Result<Event, Infallible>>> {
    let mut receiver = updates.subscribe();
    receiver.mark_changed();
    let events = stream::unfold(receiver, |mut receiver| async move {
        receiver.changed().await.ok()?;
        let revision = *receiver.borrow_and_update();
        let event = Event::default().event("plan").data(revision.to_string());
        Some((Ok(event), receiver))
    });
    Sse::new(events).keep_alive(KeepAlive::new().interval(Duration::from_secs(15)))
}
