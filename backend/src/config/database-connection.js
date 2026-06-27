const { Pool } = require("pg");
require("dotenv").config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,

  ssl: {
    rejectUnauthorized: false,
  },
});

const executeQuery = async (query, params = []) => {
  try {
    const result = await pool.query(query, params);

    return result;
  } catch (error) {
    console.error("Database Query Error:", error.message);

    throw error;
  }
};

module.exports = {
  executeQuery,
};
