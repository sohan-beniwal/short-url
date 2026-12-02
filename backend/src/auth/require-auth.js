const jwt = require("jsonwebtoken");

const getUserFromRequest = (req) => {
  const authorization = req.get("authorization");

  if (!authorization) return null;

  const [scheme, token] = authorization.split(" ");

  if (scheme !== "Bearer" || !token) {
    const error = new Error("Invalid authorization header");
    error.status = 401;
    throw error;
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    return { id: payload.id };
  } catch {
    const error = new Error("Invalid or expired token");
    error.status = 401;
    throw error;
  }
};

const optionalAuth = (req, res, next) => {
  try {
    req.user = getUserFromRequest(req);
    next();
  } catch (error) {
    res.status(error.status || 401).json({ message: error.message });
  }
};

const requireAuth = (req, res, next) => {
  optionalAuth(req, res, () => {
    if (!req.user) {
      return res.status(401).json({ message: "Sign in to manage your links" });
    }

    next();
  });
};

module.exports = { optionalAuth, requireAuth };
