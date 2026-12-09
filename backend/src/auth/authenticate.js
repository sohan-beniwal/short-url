const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const { randomUUID } = require("crypto");
const { executeQuery, executeTransaction } = require("../config/database-connection");
const ERROR_CODES = require("../constants/error-codes");
const MESSAGES = require("../constants/messages");
const QUERIES = require("../queries");

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const generateToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error(MESSAGES.AUTH.JWT_SECRET_NOT_CONFIGURED);
  }

  return jwt.sign(
    {
      id: user.id,
      email: user.email,
    },

    process.env.JWT_SECRET,

    {
      expiresIn: "7d",
    },
  );
};

const registerUser = async (name, email, password) => {
  const hashedPassword = await bcrypt.hash(password, 10);
  const verificationToken = randomUUID();

  const result = await executeQuery(
    QUERIES.INSERT_USER,
    [name, email, hashedPassword, verificationToken],
  );

  return result.rows[0];
};

const resendVerification = async (email, password) => {
  return executeTransaction(async (query) => {
    const result = await query(QUERIES.FIND_USER_CREDENTIALS_BY_EMAIL_FOR_UPDATE, [email]);
    const user = result.rows[0];

    if (!user || !user.password || !(await bcrypt.compare(password, user.password))) {
      const error = new Error(MESSAGES.AUTH.EMAIL_OR_PASSWORD_INCORRECT);
      error.status = 401;
      throw error;
    }

    if (user.email_verified) {
      const error = new Error(MESSAGES.AUTH.EMAIL_ALREADY_VERIFIED);
      error.status = 409;
      throw error;
    }

    const verificationToken = randomUUID();
    const updatedUser = await query(QUERIES.UPDATE_VERIFICATION_TOKEN_FOR_USER, [
      verificationToken,
      user.id,
    ]);

    if (!updatedUser.rows[0]) {
      const error = new Error(MESSAGES.AUTH.EMAIL_ALREADY_VERIFIED);
      error.status = 409;
      throw error;
    }

    return updatedUser.rows[0];
  });
};

const verifyEmail = async (token) => {
  const result = await executeQuery(QUERIES.VERIFY_USER_BY_TOKEN, [token]);

  return result.rows[0];
};

const loginUser = async (email, password) => {
  const result = await executeQuery(QUERIES.FIND_USER_CREDENTIALS_BY_EMAIL, [email]);

  const user = result.rows[0];

  if (!user || !user.password) {
    const error = new Error(MESSAGES.AUTH.INVALID_EMAIL_OR_PASSWORD);
    error.status = 401;
    throw error;
  }
  const valid = await bcrypt.compare(password, user.password);

  if (!valid) {
    const error = new Error(MESSAGES.AUTH.INVALID_EMAIL_OR_PASSWORD);
    error.status = 401;
    throw error;
  }

  if (!user.email_verified) {
    const error = new Error(MESSAGES.AUTH.EMAIL_NOT_VERIFIED);
    error.status = 403;
    error.code = ERROR_CODES.EMAIL_NOT_VERIFIED;
    throw error;
  }

  return {
    user: { id: user.id, name: user.name, email: user.email },
    token: generateToken(user),
  };
};

const googleLogin = async (googleToken) => {
  let ticket;
  try {
    ticket = await googleClient.verifyIdToken({
      idToken: googleToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
  } catch {
    const error = new Error(MESSAGES.AUTH.INVALID_GOOGLE_CREDENTIAL);
    error.status = 401;
    throw error;
  }

  const payload = ticket.getPayload();

  if (!payload?.email || !payload.name || !payload.sub || !payload.email_verified) {
    const error = new Error(MESSAGES.AUTH.GOOGLE_EMAIL_NOT_VERIFIED);
    error.status = 401;
    throw error;
  }

  const { email, name, sub } = payload;

  const result = await executeQuery(QUERIES.UPSERT_GOOGLE_USER_BY_EMAIL, [name, email, sub]);
  const user = result.rows[0];

  return {
    user: { id: user.id, name: user.name, email: user.email },
    token: generateToken(user),
  };
};

module.exports = {
  registerUser,
  resendVerification,
  verifyEmail,
  loginUser,
  googleLogin,
};
