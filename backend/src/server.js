require("dotenv").config();

const app = require("./app");
const { initializeDatabase } = require("./config/database-connection");

const PORT = process.env.PORT || 5000;

initializeDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Unable to initialize the database:", error.message);
    process.exitCode = 1;
  });
