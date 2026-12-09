const express = require("express");
const cors = require("cors");
const { randomUUID } = require("crypto");

const shortUrlRoute = require("./routes/shorturl");
const authRoute = require("./routes/auth");
const redirectRoute = require("./routes/redirect");
const { logError, logApiRequest } = require("./utils/logger");
const MESSAGES = require("./constants/messages");

const app = express();
const allowedOrigins = new Set(
  [
    process.env.FRONTEND_URL?.replace(/\/+$/, ""),
    "http://localhost:5173",
    "http://127.0.0.1:5173",
  ].filter(Boolean),
);

app.use((req, res, next) => {
  req.id = randomUUID();
  req.apiLogPath = req.originalUrl.split("?")[0];
  res.setHeader("X-Request-Id", req.id);
  const startedAt = Date.now();

  const originalJson = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode >= 400 && typeof body?.message === "string") {
      res.locals.apiError = body.message;
    }
    return originalJson(body);
  };

  const originalSend = res.send.bind(res);
  res.send = (body) => {
    if (res.statusCode >= 400 && typeof body === "string") {
      res.locals.apiError = body;
    }
    return originalSend(body);
  };

  res.on("finish", () => {
    logApiRequest(req, res, Date.now() - startedAt);
  });

  next();
});

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }

      return callback(null, false);
    },
    exposedHeaders: ["X-Request-Id"],
  }),
);

app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoute);
app.use("/api", shortUrlRoute);
app.use("/", redirectRoute);

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);

  res.locals.apiError = error.message;
  const statusCode = Number.isInteger(error.status) ? error.status : 500;
  if (statusCode >= 500) {
    logError("http.unhandled_error", error, { requestId: req.id });
  }

  return res.status(statusCode).json({
    message: statusCode >= 500 ? MESSAGES.INTERNAL_SERVER_ERROR : error.message,
  });
});

module.exports = app;
