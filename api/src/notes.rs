use axum::{
    Extension, Json,
    extract::{
        Path, Query, State,
        rejection::{JsonRejection, PathRejection, QueryRejection},
    },
    http::{HeaderMap, HeaderValue, StatusCode, header},
    response::{IntoResponse, Response},
};
use chrono::{DateTime, Datelike, Utc};
use serde::{Deserialize, Serialize};
use sqlx::{FromRow, PgPool};

use crate::{auth::Owner, error::ApiError};

#[derive(FromRow, Serialize)]
#[serde(rename_all = "camelCase")]
struct NoteSummary {
    id: String,
    title: String,
    created_at: DateTime<Utc>,
    updated_at: DateTime<Utc>,
    revision: i64,
}

#[derive(FromRow, Serialize)]
pub struct Note {
    #[serde(flatten)]
    #[sqlx(flatten)]
    summary: NoteSummary,
    content: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NotePage {
    notes: Vec<NoteSummary>,
    next_cursor: Option<String>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct PageQuery {
    limit: Option<u16>,
    cursor: Option<String>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct CreateNote {
    id: String,
    title: String,
    content: String,
    created_at: Option<DateTime<Utc>>,
    updated_at: Option<DateTime<Utc>>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct EditNote {
    title: String,
    content: String,
}

pub async fn list(
    State(pool): State<PgPool>,
    Extension(Owner(owner)): Extension<Owner>,
    query: Result<Query<PageQuery>, QueryRejection>,
) -> Result<Json<NotePage>, ApiError> {
    let Query(query) = query.map_err(|_| ApiError::bad_request("Invalid pagination parameters"))?;
    let limit = query.limit.unwrap_or(50);
    if !(1..=100).contains(&limit) {
        return Err(ApiError::bad_request("Limit must be between 1 and 100"));
    }
    let (before, id) = match query.cursor.as_deref() {
        Some(cursor) => parse_cursor(cursor)?,
        None => (DateTime::<Utc>::MAX_UTC, ""),
    };
    let mut rows = sqlx::query_as::<_, NoteSummary>(
        "SELECT id, title, created_at, updated_at, revision
         FROM notes WHERE owner_id = $1 AND NOT deleted AND (created_at, id) < ($2, $3)
         ORDER BY created_at DESC, id DESC LIMIT $4",
    )
    .bind(owner)
    .bind(before)
    .bind(id)
    .bind(i64::from(limit) + 1)
    .fetch_all(&pool)
    .await?;
    let next_cursor = if rows.len() > usize::from(limit) {
        rows.pop();
        rows.last()
            .map(|row| format!("{}:{}", row.created_at.timestamp_micros(), row.id))
    } else {
        None
    };
    Ok(Json(NotePage {
        notes: rows,
        next_cursor,
    }))
}

pub async fn get(
    State(pool): State<PgPool>,
    Extension(Owner(owner)): Extension<Owner>,
    path: Result<Path<String>, PathRejection>,
) -> Result<Response, ApiError> {
    let id = path_id(path)?;
    let note = sqlx::query_as::<_, Note>(
        "SELECT id, title, content, created_at, updated_at, revision
         FROM notes WHERE owner_id = $1 AND id = $2 AND NOT deleted",
    )
    .bind(owner)
    .bind(id)
    .fetch_optional(&pool)
    .await?
    .ok_or_else(|| ApiError::new(StatusCode::NOT_FOUND, "not_found", "Note not found"))?;
    Ok(note_response(StatusCode::OK, note))
}

pub async fn create(
    State(pool): State<PgPool>,
    Extension(Owner(owner)): Extension<Owner>,
    body: Result<Json<CreateNote>, JsonRejection>,
) -> Result<Response, ApiError> {
    let Json(input) = body?;
    validate_id(&input.id)?;
    validate_edit(&input.title, &input.content)?;
    let now = Utc::now();
    let created_at = input.created_at.unwrap_or(now);
    let updated_at = input.updated_at.unwrap_or(now.max(created_at));
    if !(0..=9999).contains(&created_at.year()) || !(0..=9999).contains(&updated_at.year()) {
        return Err(ApiError::bad_request(
            "Note timestamps must use years 0000–9999 in UTC",
        ));
    }
    if updated_at < created_at {
        return Err(ApiError::bad_request(
            "updatedAt must be on or after createdAt",
        ));
    }
    let note = sqlx::query_as::<_, Note>(
        "INSERT INTO notes (owner_id, id, title, content, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (owner_id, id) DO NOTHING
         RETURNING id, title, content, created_at, updated_at, revision",
    )
    .bind(owner)
    .bind(input.id)
    .bind(input.title)
    .bind(input.content)
    .bind(created_at)
    .bind(updated_at)
    .fetch_optional(&pool)
    .await?
    .ok_or_else(|| {
        ApiError::new(
            StatusCode::CONFLICT,
            "id_in_use",
            "This note ID has already been used",
        )
    })?;
    let location = format!("/v1/notes/{}", note.summary.id).parse().unwrap();
    let mut response = note_response(StatusCode::CREATED, note);
    response.headers_mut().insert(header::LOCATION, location);
    Ok(response)
}

pub async fn update(
    State(pool): State<PgPool>,
    Extension(Owner(owner)): Extension<Owner>,
    path: Result<Path<String>, PathRejection>,
    headers: HeaderMap,
    body: Result<Json<EditNote>, JsonRejection>,
) -> Result<Response, ApiError> {
    let id = path_id(path)?;
    let revision = expected_revision(&headers)?;
    let Json(input) = body?;
    validate_edit(&input.title, &input.content)?;
    let note = sqlx::query_as::<_, Note>(
        "UPDATE notes SET title = $4, content = $5,
             updated_at = GREATEST(updated_at, statement_timestamp()), revision = revision + 1
         WHERE owner_id = $1 AND id = $2 AND revision = $3 AND NOT deleted
         RETURNING id, title, content, created_at, updated_at, revision",
    )
    .bind(owner)
    .bind(id)
    .bind(revision)
    .bind(input.title)
    .bind(input.content)
    .fetch_optional(&pool)
    .await?
    .ok_or_else(precondition_failed)?;
    Ok(note_response(StatusCode::OK, note))
}

pub async fn delete(
    State(pool): State<PgPool>,
    Extension(Owner(owner)): Extension<Owner>,
    path: Result<Path<String>, PathRejection>,
    headers: HeaderMap,
) -> Result<StatusCode, ApiError> {
    let id = path_id(path)?;
    let revision = expected_revision(&headers)?;
    // Reserve the ID so retries from an offline client cannot recreate a deleted note.
    let result = sqlx::query(
        "UPDATE notes SET deleted = TRUE, title = '', content = ''
         WHERE owner_id = $1 AND id = $2 AND revision = $3 AND NOT deleted",
    )
    .bind(owner)
    .bind(id)
    .bind(revision)
    .execute(&pool)
    .await?;
    if result.rows_affected() == 0 {
        return Err(precondition_failed());
    }
    Ok(StatusCode::NO_CONTENT)
}

fn note_response(status: StatusCode, note: Note) -> Response {
    let etag: HeaderValue = format!("\"{}\"", note.summary.revision).parse().unwrap();
    (status, [(header::ETAG, etag)], Json(note)).into_response()
}

fn parse_cursor(cursor: &str) -> Result<(DateTime<Utc>, &str), ApiError> {
    let invalid = || ApiError::bad_request("Invalid pagination cursor");
    let (micros, id) = cursor.split_once(':').ok_or_else(invalid)?;
    let timestamp = micros
        .parse()
        .ok()
        .and_then(DateTime::from_timestamp_micros)
        .filter(|timestamp| (0..=9999).contains(&timestamp.year()))
        .ok_or_else(invalid)?;
    validate_id(id).map_err(|_| invalid())?;
    Ok((timestamp, id))
}

fn path_id(path: Result<Path<String>, PathRejection>) -> Result<String, ApiError> {
    let Path(id) = path.map_err(|_| ApiError::bad_request("Invalid note ID"))?;
    validate_id(&id)?;
    Ok(id)
}

fn validate_id(id: &str) -> Result<(), ApiError> {
    if !(1..=128).contains(&id.len())
        || !id
            .bytes()
            .all(|byte| byte.is_ascii_alphanumeric() || matches!(byte, b'-' | b'_'))
    {
        return Err(ApiError::bad_request(
            "Note ID must be 1–128 ASCII letters, digits, hyphens or underscores",
        ));
    }
    Ok(())
}

fn validate_edit(title: &str, content: &str) -> Result<(), ApiError> {
    if title.len() > 4 * 1024 || content.len() > 1024 * 1024 {
        return Err(ApiError::new(
            StatusCode::PAYLOAD_TOO_LARGE,
            "payload_too_large",
            "Title may use up to 4 KiB and content up to 1 MiB",
        ));
    }
    if title.contains('\0') || content.contains('\0') {
        return Err(ApiError::bad_request(
            "Title and content must not contain NUL characters",
        ));
    }
    Ok(())
}

fn expected_revision(headers: &HeaderMap) -> Result<i64, ApiError> {
    let mut values = headers.get_all(header::IF_MATCH).iter();
    let first = values.next().ok_or_else(|| {
        ApiError::new(
            StatusCode::PRECONDITION_REQUIRED,
            "if_match_required",
            "Send the note's current ETag in If-Match",
        )
    })?;
    first
        .to_str()
        .ok()
        .filter(|_| values.next().is_none())
        .and_then(|value| value.trim().strip_prefix('"')?.strip_suffix('"'))
        .filter(|value| !value.starts_with('0') && value.bytes().all(|byte| byte.is_ascii_digit()))
        .and_then(|value| value.parse::<i64>().ok())
        .ok_or_else(|| ApiError::bad_request("If-Match must contain one quoted note revision"))
}

fn precondition_failed() -> ApiError {
    ApiError::new(
        StatusCode::PRECONDITION_FAILED,
        "revision_mismatch",
        "The note no longer matches this revision",
    )
}
