const redactMessage = (message) =>
  String(message || "Unknown error")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[redacted-email]")
    .replace(
      /\b(password|token|secret|authorization|credential)\s*[:=]\s*\S+/gi,
      "$1=[redacted]",
    )
    .replace(/https?:\/\/\S+/gi, "[redacted-url]")
    .slice(0, 500);

const logError = (context, error, metadata = {}) => {
  const record = {
    timestamp: new Date().toISOString(),
    level: "error",
    context,
    ...metadata,
    error: {
      name: error?.name || "Error",
      message: redactMessage(error?.message),
      ...(error?.code && { code: String(error.code).slice(0, 80) }),
      ...(error?.responseCode && { responseCode: Number(error.responseCode) }),
      ...(error?.command && { command: String(error.command).slice(0, 80) }),
      ...(error?.errno && { errno: String(error.errno).slice(0, 80) }),
      ...(error?.syscall && { syscall: String(error.syscall).slice(0, 80) }),
    },
  };

  console.error(JSON.stringify(record));
};

const logApiRequest = (req, res, durationMs) => {
  const path = req.apiLogPath || req.originalUrl.split("?")[0];
  const isApiPath = path.startsWith("/api/") || path === "/api";

  const statusCode = res.statusCode;
  const level = statusCode >= 500 ? "error" : statusCode >= 400 ? "warn" : "info";
  const record = {
    timestamp: new Date().toISOString(),
    level,
    event: "http.request",
    requestId: req.id,
    method: req.method,
    path,
    isApiPath,
    statusCode,
    durationMs,
    host: req.get("host"),
    ...(req.user?.id && { userId: req.user.id }),
    ...(req.get("origin") && { origin: req.get("origin") }),
    ...(req.get("user-agent") && { userAgent: req.get("user-agent") }),
    ...(statusCode >= 400 && {
      error: redactMessage(res.locals.apiError || res.statusMessage),
    }),
  };
  const line = JSON.stringify(record);

  if (statusCode >= 500) {
    console.error(line);
  } else if (statusCode >= 400) {
    console.warn(line);
  } else {
    console.log(line);
  }
};

module.exports = { logError, logApiRequest };
