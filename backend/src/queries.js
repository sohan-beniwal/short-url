const CREATE_USERS_TABLE = `
  CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password TEXT,
    verification_token TEXT,
    google_id TEXT,
    provider TEXT NOT NULL DEFAULT 'email',
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )
`;

const CREATE_URLS_TABLE = `
  CREATE TABLE IF NOT EXISTS urls (
    id SERIAL PRIMARY KEY,
    short_code VARCHAR(16) NOT NULL UNIQUE,
    original_url TEXT NOT NULL,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    clicks INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )
`;

const CREATE_URLS_USER_INDEX = `
  CREATE INDEX IF NOT EXISTS urls_user_id_idx ON urls(user_id)
`;

const INSERT_USER = `
  INSERT INTO users (name, email, password, verification_token)
  VALUES ($1, $2, $3, $4)
  RETURNING id, name, email, verification_token
`;

const FIND_USER_CREDENTIALS_BY_EMAIL = `
  SELECT id, name, email, password, email_verified
  FROM users
  WHERE email = $1
`;

const FIND_USER_CREDENTIALS_BY_EMAIL_FOR_UPDATE = `
  SELECT id, name, email, password, email_verified
  FROM users
  WHERE email = $1
  FOR UPDATE
`;

const UPDATE_VERIFICATION_TOKEN_FOR_USER = `
  UPDATE users
  SET verification_token = $1
  WHERE id = $2 AND email_verified = FALSE
  RETURNING id, name, email, verification_token
`;

const VERIFY_USER_BY_TOKEN = `
  UPDATE users
  SET email_verified = TRUE, verification_token = NULL
  WHERE verification_token = $1
  RETURNING id, name, email, email_verified
`;

const UPSERT_GOOGLE_USER_BY_EMAIL = `
  INSERT INTO users (name, email, google_id, provider, email_verified)
  VALUES ($1, $2, $3, 'google', TRUE)
  ON CONFLICT (email) DO UPDATE SET email = EXCLUDED.email
  RETURNING id, name, email
`;

const INSERT_SHORT_URL = `
  INSERT INTO urls (short_code, original_url, user_id)
  VALUES ($1, $2, $3)
  ON CONFLICT (short_code) DO NOTHING
  RETURNING short_code
`;

const FIND_USER_SHORT_URLS = `
  SELECT id, short_code, original_url, clicks, is_active, created_at
  FROM urls
  WHERE user_id = $1
  ORDER BY created_at DESC
`;

const UPDATE_USER_SHORT_URL_STATUS = `
  UPDATE urls
  SET is_active = $1
  WHERE id = $2 AND user_id = $3
  RETURNING id, is_active
`;

const TRACK_ACTIVE_USER_SHORT_URL_CLICK = `
  UPDATE urls
  SET clicks = clicks + 1
  WHERE short_code = $1 AND is_active = TRUE AND user_id IS NOT NULL
  RETURNING original_url
`;

const FIND_SHORT_URL_BY_CODE = `
  SELECT original_url, is_active
  FROM urls
  WHERE short_code = $1
`;

const BEGIN_TRANSACTION = "BEGIN";
const COMMIT_TRANSACTION = "COMMIT";
const ROLLBACK_TRANSACTION = "ROLLBACK";

module.exports = Object.freeze({
  BEGIN_TRANSACTION,
  COMMIT_TRANSACTION,
  CREATE_URLS_TABLE,
  CREATE_URLS_USER_INDEX,
  CREATE_USERS_TABLE,
  FIND_SHORT_URL_BY_CODE,
  FIND_USER_CREDENTIALS_BY_EMAIL,
  FIND_USER_CREDENTIALS_BY_EMAIL_FOR_UPDATE,
  FIND_USER_SHORT_URLS,
  INSERT_SHORT_URL,
  INSERT_USER,
  ROLLBACK_TRANSACTION,
  TRACK_ACTIVE_USER_SHORT_URL_CLICK,
  UPDATE_USER_SHORT_URL_STATUS,
  UPDATE_VERIFICATION_TOKEN_FOR_USER,
  UPSERT_GOOGLE_USER_BY_EMAIL,
  VERIFY_USER_BY_TOKEN,
});
