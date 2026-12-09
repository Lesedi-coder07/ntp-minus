use axum::{
    body::{Body, to_bytes},
    http::{Request, Response},
};
use sha2::{Digest, Sha256};
use tower::ServiceExt;

use super::*;

const WEB_TOKEN: &str = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
const MAC_TOKEN: &str = "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";
const OTHER_TOKEN: &str = "cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc";
const NOTES: &str = "/v1/notes";
const FIRST_NOTE: &str = "/v1/notes/note-1767225600000-x1";
const ORIGIN: &str = "http://localhost:3000";

fn test_app(pool: PgPool) -> Router {
    let tokens = serde_json::to_string(&std::collections::HashMap::from([
        (
            hex::encode(Sha256::digest(WEB_TOKEN)),
            "00000000-0000-4000-8000-000000000001",
        ),
        (
            hex::encode(Sha256::digest(MAC_TOKEN)),
            "00000000-0000-4000-8000-000000000001",
        ),
        (
            hex::encode(Sha256::digest(OTHER_TOKEN)),
            "00000000-0000-4000-8000-000000000002",
        ),
    ]))
    .unwrap();
    app(
        pool,
        Tokens::parse(&tokens).unwrap(),
        vec![parse_origin(ORIGIN).unwrap()],
    )
}

async fn send(
    app: &Router,
    method: Method,
    path: &str,
    token: Option<&str>,
    revision: Option<&str>,
    json: Option<Value>,
) -> Response<Body> {
    let mut request = Request::builder()
        .method(method)
        .uri(path)
        .header(header::ORIGIN, ORIGIN);
    if let Some(token) = token {
        request = request.header(header::AUTHORIZATION, format!("Bearer {token}"));
    }
    if let Some(revision) = revision {
        request = request.header(header::IF_MATCH, revision);
    }
    let body = json.map_or_else(Body::empty, |payload| Body::from(payload.to_string()));
    app.clone()
        .oneshot(
            request
                .header(header::CONTENT_TYPE, "application/json")
                .body(body)
                .unwrap(),
        )
        .await
        .unwrap()
}

async fn response_json(response: Response<Body>) -> Value {
    let bytes = to_bytes(response.into_body(), 2 * 1024 * 1024)
        .await
        .unwrap();
    serde_json::from_slice(&bytes).unwrap()
}

#[tokio::test]
async fn authenticates_before_reading_a_note_and_allows_browser_preflight() {
    let pool = PgPoolOptions::new()
        .connect_lazy("postgres://localhost/unused")
        .unwrap();
    let app = test_app(pool);
    let denied = send(&app, Method::GET, NOTES, None, None, None).await;
    assert_eq!(denied.status(), StatusCode::UNAUTHORIZED);
    assert_eq!(denied.headers()[header::WWW_AUTHENTICATE], "Bearer");
    assert_eq!(denied.headers()[header::CACHE_CONTROL], "no-store");
    assert_eq!(
        denied.headers()[header::ACCESS_CONTROL_ALLOW_ORIGIN],
        ORIGIN
    );

    let invalid = send(&app, Method::GET, NOTES, Some(&"d".repeat(64)), None, None).await;
    assert_eq!(invalid.status(), StatusCode::UNAUTHORIZED);

    for origin in [ORIGIN, "https://other.example"] {
        let preflight = app
            .clone()
            .oneshot(
                Request::builder()
                    .method(Method::OPTIONS)
                    .uri(FIRST_NOTE)
                    .header(header::ORIGIN, origin)
                    .header(header::ACCESS_CONTROL_REQUEST_METHOD, "PATCH")
                    .header(
                        header::ACCESS_CONTROL_REQUEST_HEADERS,
                        "authorization, content-type, if-match",
                    )
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(preflight.status(), StatusCode::OK);
        assert_eq!(
            preflight
                .headers()
                .contains_key(header::ACCESS_CONTROL_ALLOW_ORIGIN),
            origin == ORIGIN
        );
    }
    assert!(parse_origin("*").is_err());
    assert!(parse_origin("http://localhost:3000/path").is_err());
    assert!(parse_origin("http://localhost:3000/").is_err());
}

#[tokio::test]
async fn rejects_invalid_writes_without_contacting_the_database() {
    let pool = PgPoolOptions::new()
        .connect_lazy("postgres://localhost/unused")
        .unwrap();
    let app = test_app(pool);
    for (revision, status) in [
        (None, StatusCode::PRECONDITION_REQUIRED),
        (Some("W/\"1\""), StatusCode::BAD_REQUEST),
        (Some("\"0\""), StatusCode::BAD_REQUEST),
        (Some("*"), StatusCode::BAD_REQUEST),
    ] {
        let response = send(
            &app,
            Method::PATCH,
            FIRST_NOTE,
            Some(WEB_TOKEN),
            revision,
            Some(json!({ "title": "Note", "content": "" })),
        )
        .await;
        assert_eq!(response.status(), status);
    }
    for (content, status) in [
        (String::from("nul\0"), StatusCode::BAD_REQUEST),
        ("x".repeat(1024 * 1024 + 1), StatusCode::PAYLOAD_TOO_LARGE),
        (
            "x".repeat(2 * 1024 * 1024 + 1),
            StatusCode::PAYLOAD_TOO_LARGE,
        ),
    ] {
        let response = send(
            &app,
            Method::POST,
            NOTES,
            Some(WEB_TOKEN),
            None,
            Some(json!({ "id": "a", "title": "Note", "content": content })),
        )
        .await;
        assert_eq!(response.status(), status);
    }
}

#[sqlx::test(migrations = "./migrations")]
#[ignore = "requires PostgreSQL and a DATABASE_URL role with CREATEDB"]
async fn notes_round_trip_with_owner_isolation_pagination_and_concurrent_edits(pool: PgPool) {
    let app = test_app(pool);
    let initial = json!({
        "id": "note-1767225600000-x1",
        "title": "Shared by my devices",
        "content": "<p><strong>formatted</strong></p>",
        "createdAt": "2026-01-01T00:00:00.123Z",
        "updatedAt": "2026-01-02T00:00:00.456Z"
    });
    let created = send(
        &app,
        Method::POST,
        NOTES,
        Some(WEB_TOKEN),
        None,
        Some(initial.clone()),
    )
    .await;
    assert_eq!(created.status(), StatusCode::CREATED);
    assert_eq!(created.headers()[header::LOCATION], FIRST_NOTE);
    assert_eq!(created.headers()[header::ETAG], "\"1\"");
    let expected = response_json(created).await;
    for key in ["id", "title", "content", "createdAt", "updatedAt"] {
        assert_eq!(expected[key], initial[key]);
    }
    let from_mac = send(&app, Method::GET, FIRST_NOTE, Some(MAC_TOKEN), None, None).await;
    assert_eq!(response_json(from_mac).await, expected);
    let denied = send(&app, Method::GET, FIRST_NOTE, Some(OTHER_TOKEN), None, None).await;
    assert_eq!(denied.status(), StatusCode::NOT_FOUND);
    let denied = send(
        &app,
        Method::DELETE,
        FIRST_NOTE,
        Some(OTHER_TOKEN),
        Some("\"1\""),
        None,
    )
    .await;
    assert_eq!(denied.status(), StatusCode::PRECONDITION_FAILED);
    let other_page = send(&app, Method::GET, NOTES, Some(OTHER_TOKEN), None, None).await;
    assert_eq!(
        response_json(other_page).await,
        json!({ "notes": [], "nextCursor": null })
    );
    let other_create = send(
        &app,
        Method::POST,
        NOTES,
        Some(OTHER_TOKEN),
        None,
        Some(initial.clone()),
    )
    .await;
    assert_eq!(other_create.status(), StatusCode::CREATED);

    let second = send(
        &app,
        Method::POST,
        NOTES,
        Some(WEB_TOKEN),
        None,
        Some(json!({
            "id": "second",
            "title": "Second",
            "content": "body",
            "createdAt": initial["createdAt"],
            "updatedAt": initial["updatedAt"]
        })),
    )
    .await;
    assert_eq!(second.status(), StatusCode::CREATED);
    let first_page = send(
        &app,
        Method::GET,
        "/v1/notes?limit=1",
        Some(WEB_TOKEN),
        None,
        None,
    )
    .await;
    let first_page = response_json(first_page).await;
    assert_eq!(first_page["notes"][0]["id"], "second");
    assert!(first_page["notes"][0].get("content").is_none());
    let cursor = first_page["nextCursor"].as_str().unwrap();
    let next = send(
        &app,
        Method::GET,
        &format!("/v1/notes?limit=1&cursor={cursor}"),
        Some(MAC_TOKEN),
        None,
        None,
    )
    .await;
    let next = response_json(next).await;
    assert_eq!(next["notes"][0]["id"], initial["id"]);
    assert!(next["nextCursor"].is_null());

    let (web, mac) = tokio::join!(
        send(
            &app,
            Method::PATCH,
            FIRST_NOTE,
            Some(WEB_TOKEN),
            Some("\"1\""),
            Some(json!({ "title": "Web", "content": "web edit" }))
        ),
        send(
            &app,
            Method::PATCH,
            FIRST_NOTE,
            Some(MAC_TOKEN),
            Some("\"1\""),
            Some(json!({ "title": "Mac", "content": "mac edit" }))
        ),
    );
    let (winner, stale) = if web.status() == StatusCode::OK {
        (web, mac)
    } else {
        (mac, web)
    };
    assert_eq!(winner.status(), StatusCode::OK);
    assert_eq!(winner.headers()[header::ETAG], "\"2\"");
    assert_eq!(stale.status(), StatusCode::PRECONDITION_FAILED);
    let deleted = send(
        &app,
        Method::DELETE,
        FIRST_NOTE,
        Some(MAC_TOKEN),
        Some("\"2\""),
        None,
    )
    .await;
    assert_eq!(deleted.status(), StatusCode::NO_CONTENT);
    let missing = send(&app, Method::GET, FIRST_NOTE, Some(WEB_TOKEN), None, None).await;
    assert_eq!(missing.status(), StatusCode::NOT_FOUND);
    let retry = send(
        &app,
        Method::POST,
        NOTES,
        Some(WEB_TOKEN),
        None,
        Some(initial),
    )
    .await;
    assert_eq!(retry.status(), StatusCode::CONFLICT);
    let after_delete = send(&app, Method::GET, NOTES, Some(WEB_TOKEN), None, None).await;
    assert_eq!(
        response_json(after_delete).await["notes"]
            .as_array()
            .unwrap()
            .len(),
        1
    );
}
