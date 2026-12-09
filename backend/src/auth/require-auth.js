const jwt = require("jsonwebtoken");
const MESSAGES = require("../constants/messages");

const getUserFromRequest = (req) => {
  const authorization = req.get("authorization");

  if (!authorization) return null;

  const [scheme, token] = authorization.split(" ");

  if (scheme !== "Bearer" || !token) {
    const error = new Error(MESSAGES.AUTH.INVALID_AUTHORIZATION_HEADER);
    error.status = 401;
    throw error;
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    return { id: payload.id };
  } catch {
    const error = new Error(MESSAGES.AUTH.INVALID_OR_EXPIRED_TOKEN);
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
      return res.status(401).json({ message: MESSAGES.AUTH.SIGN_IN_TO_MANAGE_LINKS });
    }

    next();
  });
};

module.exports = { optionalAuth, requireAuth };
