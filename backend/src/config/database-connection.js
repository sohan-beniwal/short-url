const { Pool } = require("pg");
require("dotenv").config();
const { logError } = require("../utils/logger");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,

  ssl: {
    rejectUnauthorized: false,
  },
});

const initializeDatabase = async () => {
  await pool.query(`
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
    );

    CREATE TABLE IF NOT EXISTS urls (
      id SERIAL PRIMARY KEY,
      short_code VARCHAR(16) NOT NULL UNIQUE,
      original_url TEXT NOT NULL,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      clicks INTEGER NOT NULL DEFAULT 0,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS urls_user_id_idx ON urls(user_id);
  `);
};

const executeQuery = async (query, params = []) => {
  try {
    const result = await pool.query(query, params);

    return result;
  } catch (error) {
    logError("database.query_failed", error, {
      code: error.code,
      constraint: error.constraint,
    });

    throw error;
  }
};

module.exports = {
  executeQuery,
  initializeDatabase,
};
