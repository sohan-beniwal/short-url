const express = require("express");
const { executeQuery } = require("../config/database-connection");

const router = express.Router();

router.post("/shorturl", async (req, res) => {
  const { originalUrl } = req.body;
  const rows = await executeQuery("SELECT * FROM URLS");
  return res.send(rows?.rows);
});

module.exports = router;
