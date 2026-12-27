CREATE TABLE IF NOT EXISTS users (
  id            BIGSERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  high_sys      INT NOT NULL DEFAULT 140,
  high_dia      INT NOT NULL DEFAULT 90,
  low_sys       INT NOT NULL DEFAULT 90,
  low_dia       INT NOT NULL DEFAULT 60,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS records (
  id      BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind    TEXT NOT NULL CHECK (kind IN ('condition', 'allergy', 'medication')),
  label   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS readings (
  id       BIGSERIAL PRIMARY KEY,
  user_id  BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  systolic  INT NOT NULL CHECK (systolic BETWEEN 50 AND 300),
  diastolic INT NOT NULL CHECK (diastolic BETWEEN 30 AND 200),
  taken_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS contacts (
  id      BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name    TEXT NOT NULL,
  phone   TEXT NOT NULL
);
