CREATE TABLE IF NOT EXISTS connections (
  id           BIGSERIAL PRIMARY KEY,
  owner_id     BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  viewer_id    BIGINT REFERENCES users(id) ON DELETE CASCADE,
  code         TEXT UNIQUE,
  see_records  BOOLEAN NOT NULL DEFAULT false,
  see_readings BOOLEAN NOT NULL DEFAULT false,
  expires_at   TIMESTAMPTZ NOT NULL DEFAULT now() + interval '48 hours',
  UNIQUE (owner_id, viewer_id)
);
ALTER TABLE connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE connections ADD COLUMN IF NOT EXISTS favourite BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE connections ADD COLUMN IF NOT EXISTS removed BOOLEAN NOT NULL DEFAULT false;
