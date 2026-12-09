const { Pool } = require("pg");
require("dotenv").config();
const { logError } = require("../utils/logger");
const QUERIES = require("../queries");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,

  ssl: {
    rejectUnauthorized: false,
  },
});

const initializeDatabase = async () => {
  await executeTransaction(async (query) => {
    await query(QUERIES.CREATE_USERS_TABLE);
    await query(QUERIES.CREATE_URLS_TABLE);
    await query(QUERIES.CREATE_URLS_USER_INDEX);
  });
};

const logDatabaseError = (context, error) => {
  logError(context, error, {
    code: error.code,
    constraint: error.constraint,
  });
};

const executeQuery = async (query, params = []) => {
  try {
    return await pool.query(query, params);
  } catch (error) {
    logDatabaseError("database.query_failed", error);
    throw error;
  }
};

const executeTransaction = async (operation) => {
  let client;
  try {
    client = await pool.connect();
    await client.query(QUERIES.BEGIN_TRANSACTION);
    const result = await operation((query, params = []) => client.query(query, params));
    await client.query(QUERIES.COMMIT_TRANSACTION);
    return result;
  } catch (error) {
    if (client) {
      try {
        await client.query(QUERIES.ROLLBACK_TRANSACTION);
      } catch (rollbackError) {
        logDatabaseError("database.rollback_failed", rollbackError);
      }
    }

    if (!Number.isInteger(error?.status)) {
      logDatabaseError("database.transaction_failed", error);
    }
    throw error;
  } finally {
    if (client) client.release();
  }
};

module.exports = {
  executeQuery,
  executeTransaction,
  initializeDatabase,
};
