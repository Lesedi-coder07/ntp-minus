use std::{collections::HashMap, sync::Arc};

use axum::{
    extract::{Request, State},
    http::{StatusCode, header},
    middleware::Next,
    response::Response,
};
use sha2::{Digest, Sha256};
use uuid::Uuid;

use crate::error::ApiError;

#[derive(Clone)]
pub struct Tokens(Arc<HashMap<[u8; 32], Uuid>>);

#[derive(Clone, Copy)]
pub struct Owner(pub Uuid);

impl Tokens {
    pub fn parse(config: &str) -> Result<Self, &'static str> {
        let entries: HashMap<String, Uuid> = serde_json::from_str(config)
            .map_err(|_| "NOTES_API_TOKENS must map SHA-256 hex digests to owner UUIDs")?;
        if entries.is_empty() {
            return Err("NOTES_API_TOKENS must contain at least one token digest");
        }
        let mut tokens = HashMap::with_capacity(entries.len());
        for (digest, owner) in entries {
            let mut key = [0; 32];
            hex::decode_to_slice(digest, &mut key)
                .map_err(|_| "Token digests in NOTES_API_TOKENS must be 64 hex characters")?;
            if tokens.insert(key, owner).is_some() {
                return Err("NOTES_API_TOKENS contains a repeated digest");
            }
        }
        Ok(Self(Arc::new(tokens)))
    }
}

pub async fn authenticate(
    State(tokens): State<Tokens>,
    mut request: Request,
    next: Next,
) -> Result<Response, ApiError> {
    let mut values = request.headers().get_all(header::AUTHORIZATION).iter();
    let owner = values
        .next()
        .filter(|_| values.next().is_none())
        .and_then(|value| value.to_str().ok())
        .and_then(|value| value.split_once(' '))
        .filter(|(scheme, _)| scheme.eq_ignore_ascii_case("bearer"))
        .map(|(_, token)| token.trim_start_matches(' '))
        .filter(|token| token.len() == 64 && token.bytes().all(|byte| byte.is_ascii_hexdigit()))
        .and_then(|token| {
            let digest: [u8; 32] = Sha256::digest(token).into();
            tokens.0.get(&digest).copied()
        })
        .ok_or_else(|| {
            ApiError::new(
                StatusCode::UNAUTHORIZED,
                "unauthorized",
                "A valid bearer token is required",
            )
        })?;
    request.extensions_mut().insert(Owner(owner));
    Ok(next.run(request).await)
}
