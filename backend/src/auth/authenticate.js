const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const { randomUUID } = require("crypto");
const { executeQuery } = require("../config/database-connection");

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const generateToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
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
    `INSERT INTO users(name,email,password,verification_token) VALUES($1,$2,$3,$4) RETURNING *`,
    [name, email, hashedPassword, verificationToken],
  );

  return result.rows[0];
};

const resendVerification = async (email, password) => {
  const result = await executeQuery(
    `SELECT id, name, email, password, email_verified
     FROM users
     WHERE email = $1`,
    [email],
  );
  const user = result.rows[0];

  if (!user || !user.password || !(await bcrypt.compare(password, user.password))) {
    const error = new Error("Email or password is incorrect");
    error.status = 401;
    throw error;
  }

  if (user.email_verified) {
    const error = new Error("This email is already verified. You can log in.");
    error.status = 409;
    throw error;
  }

  const verificationToken = randomUUID();
  const updatedUser = await executeQuery(
    `UPDATE users
     SET verification_token = $1
     WHERE id = $2 AND email_verified = FALSE
     RETURNING id, name, email, verification_token`,
    [verificationToken, user.id],
  );

  if (!updatedUser.rows[0]) {
    const error = new Error("This email is already verified. You can log in.");
    error.status = 409;
    throw error;
  }

  return updatedUser.rows[0];
};

const verifyEmail = async (token) => {
  const result = await executeQuery(
    `
UPDATE users

SET
email_verified=true,
verification_token=null

WHERE verification_token=$1

RETURNING *
`,

    [token],
  );

  return result.rows[0];
};

const loginUser = async (email, password) => {
  const result = await executeQuery(
    `
SELECT *
FROM users
WHERE email=$1
`,

    [email],
  );

  const user = result.rows[0];

  if (!user || !user.password) {
    const error = new Error("Invalid email or password");
    error.status = 401;
    throw error;
  }
  if (!user.email_verified) {
    const error = new Error("Email not verified");
    error.status = 403;
    throw error;
  }

  const valid = await bcrypt.compare(password, user.password);

  if (!valid) {
    const error = new Error("Invalid email or password");
    error.status = 401;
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
    const error = new Error("Invalid Google credential");
    error.status = 401;
    throw error;
  }

  const payload = ticket.getPayload();

  if (!payload?.email || !payload.name || !payload.sub || !payload.email_verified) {
    const error = new Error("Google account email is not verified");
    error.status = 401;
    throw error;
  }

  const { email, name, sub } = payload;

  let result = await executeQuery(
    `
SELECT *
FROM users
WHERE email=$1
`,

    [email],
  );

  let user = result.rows[0];

  if (!user) {
    result = await executeQuery(
      `
INSERT INTO users

(
name,
email,
google_id,
provider,
email_verified
)

VALUES($1,$2,$3,'google',true)

RETURNING *

`,

      [name, email, sub],
    );

    user = result.rows[0];
  }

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
