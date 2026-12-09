mod auth;
mod error;
mod notes;

use std::{env, net::SocketAddr, time::Duration};

use axum::{
    Json, Router,
    extract::{DefaultBodyLimit, Request, State},
    http::{HeaderValue, Method, StatusCode, header},
    middleware::{self, Next},
    response::Response,
    routing::get,
};
use serde_json::{Value, json};
use sqlx::{
    PgPool,
    postgres::{PgConnectOptions, PgPoolOptions},
};
use tokio::{net::TcpListener, signal};
use tower_http::{cors::CorsLayer, set_header::SetResponseHeaderLayer, trace::TraceLayer};

use crate::{auth::Tokens, error::ApiError};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env().unwrap_or_else(|_| "info".into()),
        )
        .init();

    let bind: SocketAddr = env::var("NOTES_API_BIND")
        .unwrap_or_else(|_| "127.0.0.1:8080".into())
        .parse()?;
    let tokens = Tokens::parse(&env::var("NOTES_API_TOKENS")?)?;
    let origins = env::var("NOTES_API_ORIGINS")
        .unwrap_or_default()
        .split(',')
        .map(str::trim)
        .filter(|origin| !origin.is_empty())
        .map(parse_origin)
        .collect::<Result<Vec<_>, _>>()?;
    let options = env::var("DATABASE_URL")?
        .parse::<PgConnectOptions>()?
        .options([("statement_timeout", "5000")]);
    let pool = PgPoolOptions::new()
        .max_connections(10)
        .acquire_timeout(Duration::from_secs(3))
        .connect_with(options)
        .await?;
    sqlx::migrate!().run(&pool).await?;

    let listener = TcpListener::bind(bind).await?;
    tracing::info!(address = %listener.local_addr()?, "notes API listening");
    axum::serve(listener, app(pool, tokens, origins))
        .with_graceful_shutdown(shutdown_signal())
        .await?;
    Ok(())
}

fn app(pool: PgPool, tokens: Tokens, origins: Vec<HeaderValue>) -> Router {
    let notes = Router::new()
        .route("/v1/notes", get(notes::list).post(notes::create))
        .route(
            "/v1/notes/{id}",
            get(notes::get).patch(notes::update).delete(notes::delete),
        )
        .route_layer(middleware::from_fn_with_state(tokens, auth::authenticate));
    let cors = CorsLayer::new()
        .allow_origin(origins)
        .allow_methods([
            Method::GET,
            Method::HEAD,
            Method::POST,
            Method::PATCH,
            Method::DELETE,
        ])
        .allow_headers([
            header::AUTHORIZATION,
            header::CONTENT_TYPE,
            header::IF_MATCH,
        ])
        .expose_headers([header::ETAG, header::LOCATION]);

    Router::new()
        .route("/health/live", get(|| async { Json(json!({ "status": "ok" })) }))
        .route("/health/ready", get(ready))
        .merge(notes)
        .fallback(|| async { ApiError::new(StatusCode::NOT_FOUND, "not_found", "Route not found") })
        .method_not_allowed_fallback(|| async { ApiError::new(
            StatusCode::METHOD_NOT_ALLOWED, "method_not_allowed", "Method not allowed for this route",
        ) })
        .layer(DefaultBodyLimit::max(2 * 1024 * 1024))
        .layer(middleware::from_fn(request_deadline))
        .layer(cors)
        .layer(SetResponseHeaderLayer::overriding(header::CACHE_CONTROL, HeaderValue::from_static("no-store")))
        .layer(TraceLayer::new_for_http().make_span_with(|request: &axum::extract::Request| {
            let route = request.extensions().get::<axum::extract::MatchedPath>();
            tracing::info_span!("http", method = %request.method(), route = route.map(|path| path.as_str()))
        }))
        .with_state(pool)
}

fn parse_origin(origin: &str) -> Result<HeaderValue, &'static str> {
    let invalid = "NOTES_API_ORIGINS must contain exact HTTP origins without paths";
    let uri = origin.parse::<axum::http::Uri>().map_err(|_| invalid)?;
    let authority = uri.authority().ok_or(invalid)?;
    if !matches!(uri.scheme_str(), Some("http" | "https"))
        || authority.as_str().contains('@')
        || !origin.ends_with(authority.as_str())
        || uri
            .path_and_query()
            .is_some_and(|path| path.as_str() != "/")
    {
        return Err(invalid);
    }
    origin.parse().map_err(|_| invalid)
}

async fn ready(State(pool): State<PgPool>) -> Result<Json<Value>, ApiError> {
    sqlx::query_scalar::<_, i32>("SELECT 1")
        .fetch_one(&pool)
        .await?;
    Ok(Json(json!({ "status": "ok" })))
}

async fn request_deadline(request: Request, next: Next) -> Result<Response, ApiError> {
    tokio::time::timeout(Duration::from_secs(10), next.run(request))
        .await
        .map_err(|_| {
            ApiError::new(
                StatusCode::SERVICE_UNAVAILABLE,
                "request_timeout",
                "The request did not complete in time",
            )
        })
}

async fn shutdown_signal() {
    #[cfg(unix)]
    {
        let mut terminate = signal::unix::signal(signal::unix::SignalKind::terminate())
            .expect("install SIGTERM handler");
        tokio::select! {
            result = signal::ctrl_c() => result.expect("install Ctrl-C handler"),
            _ = terminate.recv() => {},
        }
    }
    #[cfg(not(unix))]
    signal::ctrl_c().await.expect("install Ctrl-C handler");
}

#[cfg(test)]
mod tests;
