const express = require("express");
const cors = require("cors");

const shortUrlRoute = require("./routes/shorturl");
const authRoute = require("./routes/auth");
const redirectRoute = require("./routes/redirect");

const app = express();

app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:5173" }));

app.use(express.json());

app.use("/api/auth", authRoute);
app.use("/api", shortUrlRoute);
app.use("/", redirectRoute);

module.exports = app;
