require("dotenv").config();

const app = require("./app");
const { initializeDatabase } = require("./config/database-connection");
const { logError } = require("./utils/logger");

const PORT = process.env.PORT || 5000;

initializeDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on ${PORT}`);
    });
  })
  .catch((error) => {
    logError("server.database_initialization_failed", error);
    process.exitCode = 1;
  });
