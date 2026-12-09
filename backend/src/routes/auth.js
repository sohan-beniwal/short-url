const express = require("express");
const nodemailer = require("nodemailer");
const {
  googleLogin,
  loginUser,
  registerUser,
  resendVerification,
  verifyEmail,
} = require("../auth/authenticate");
const MESSAGES = require("../constants/messages");
const ERROR_CODES = require("../constants/error-codes");
const { createVerificationEmail } = require("../emails/verification-email");
const { logError } = require("../utils/logger");

const router = express.Router();

const assertEmailConfigured = () => {
  const requiredSettings = [
    "SMTP_HOST",
    "SMTP_PORT",
    "SMTP_USER",
    "SMTP_PASSWORD",
    "EMAIL_FROM",
  ];

  if (requiredSettings.some((setting) => !process.env[setting])) {
    const error = new Error(MESSAGES.AUTH.EMAIL_VERIFICATION_NOT_CONFIGURED);
    error.status = 503;
    logError("auth.email_configuration_missing", error);
    throw error;
  }
};

const resendVerificationEmail = async (email, password) => {
  const user = await resendVerification(email, password);
  await sendVerificationEmail(user, user.verification_token);
};

const sendVerificationEmail = async (user, token) => {
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),
      secure: Number(process.env.SMTP_PORT) === 465,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
    });
    const verificationUrl = new URL(
      `/verify-email?token=${encodeURIComponent(token)}`,
      process.env.FRONTEND_URL || "http://localhost:5173",
    );
    const email = createVerificationEmail({
      name: user.name,
      verificationUrl: verificationUrl.toString(),
    });
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: user.email,
      replyTo: process.env.EMAIL_REPLY_TO || process.env.EMAIL_FROM,
      ...email,
    });
  } catch (cause) {
    logError("auth.verification_email_send_failed", cause, {
      smtpHost: process.env.SMTP_HOST,
      smtpPort: Number(process.env.SMTP_PORT),
    });
    const error = new Error(MESSAGES.AUTH.VERIFICATION_EMAIL_SEND_FAILED, { cause });
    error.status = 502;
    throw error;
  }
};

router.post("/signup", async (req, res) => {
  const { name, email, password } = req.body || {};
  if (
    typeof name !== "string" ||
    !name.trim() ||
    typeof email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    typeof password !== "string" ||
    password.length < 8
  ) {
    return res.status(400).json({ message: MESSAGES.AUTH.SIGNUP_VALIDATION });
  }

  try {
    assertEmailConfigured();
  } catch (error) {
    return res.status(error.status).json({ message: error.message });
  }

  try {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await registerUser(name.trim(), normalizedEmail, password);
    await sendVerificationEmail(user, user.verification_token);
    return res.status(201).json({
      message: MESSAGES.AUTH.SIGNUP_SUCCESS,
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ message: MESSAGES.AUTH.SIGNUP_EMAIL_EXISTS });
    }
    if (error.status !== 502 && !error.status) {
      logError("auth.signup_failed", error, { requestId: req.id });
    }
    return res.status(error.status || 500).json({
      message: error.status
        ? error.message
        : MESSAGES.AUTH.SIGNUP_FAILED,
    });
  }
});

router.post("/resend-verification", async (req, res) => {
  const { email, password } = req.body || {};
  if (
    typeof email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    typeof password !== "string" ||
    password.length < 8
  ) {
    return res.status(400).json({ message: MESSAGES.AUTH.RESEND_VALIDATION });
  }

  try {
    assertEmailConfigured();
    await resendVerificationEmail(email.trim().toLowerCase(), password);
    return res.json({ message: MESSAGES.AUTH.RESEND_SUCCESS });
  } catch (error) {
    if (error.status === 401 || error.status === 409) {
      return res.status(error.status).json({ message: error.message });
    }
    if (error.status !== 502 && !error.status) {
      logError("auth.resend_verification_failed", error, { requestId: req.id });
    }
    return res.status(error.status || 500).json({
      message: error.status
        ? error.message
        : MESSAGES.AUTH.RESEND_FAILED,
    });
  }
});

router.get("/verify-email", async (req, res) => {
  if (typeof req.query.token !== "string" || !req.query.token) {
    return res.status(400).json({ message: MESSAGES.AUTH.VERIFICATION_TOKEN_REQUIRED });
  }

  try {
    const user = await verifyEmail(req.query.token);
    if (!user)
      return res
        .status(400)
        .json({ message: MESSAGES.AUTH.INVALID_VERIFICATION_LINK });
    return res.json({ message: MESSAGES.AUTH.EMAIL_VERIFIED });
  } catch (error) {
    logError("auth.email_verification_failed", error, { requestId: req.id });
    return res.status(500).json({ message: MESSAGES.AUTH.EMAIL_VERIFICATION_FAILED });
  }
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ message: MESSAGES.AUTH.LOGIN_FIELDS_REQUIRED });
  }

  try {
    const result = await loginUser(email.trim().toLowerCase(), password);
    return res.json(result);
  } catch (error) {
    if (!error.status)
      logError("auth.login_failed", error, { requestId: req.id });
    return res.status(error.status || 500).json({
      message: error.status ? error.message : MESSAGES.AUTH.LOGIN_FAILED,
      ...(error.code === ERROR_CODES.EMAIL_NOT_VERIFIED && { code: error.code }),
    });
  }
});

router.post("/google", async (req, res) => {
  if (typeof req.body?.token !== "string") {
    return res.status(400).json({ message: MESSAGES.AUTH.GOOGLE_CREDENTIAL_REQUIRED });
  }

  try {
    const result = await googleLogin(req.body.token);
    return res.json(result);
  } catch (error) {
    if (!error.status)
      logError("auth.google_signin_failed", error, { requestId: req.id });
    return res.status(error.status || 500).json({
      message: error.status ? error.message : MESSAGES.AUTH.GOOGLE_LOGIN_FAILED,
    });
  }
});

module.exports = router;
