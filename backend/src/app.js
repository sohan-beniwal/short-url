const express = require("express");
const cors = require("cors");

const shortUrlRoute = require("./routes/shorturl");

const app = express();

app.use(cors());

app.use(express.json());

app.use("/api/", shortUrlRoute);

module.exports = app;
