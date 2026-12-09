CREATE TABLE notes (
    owner_id UUID NOT NULL,
    id TEXT NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    revision BIGINT NOT NULL DEFAULT 1 CHECK (revision > 0),
    deleted BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (owner_id, id)
);

CREATE INDEX notes_owner_created_idx ON notes (owner_id, created_at DESC, id DESC) WHERE NOT deleted;
