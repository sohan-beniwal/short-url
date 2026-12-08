const express = require("express");
const nodemailer = require("nodemailer");
const {
  googleLogin,
  loginUser,
  registerUser,
  resendVerification,
  verifyEmail,
} = require("../auth/authenticate");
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
    const error = new Error(
      "Email verification is not configured on the server",
    );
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
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: user.email,
      subject: "Verify your ShortURL account",
      text: `Verify your email address: ${verificationUrl.toString()}`,
    });
  } catch (cause) {
    logError("auth.verification_email_send_failed", cause, {
      smtpHost: process.env.SMTP_HOST,
      smtpPort: Number(process.env.SMTP_PORT),
    });
    const error = new Error(
      "Your account is saved, but we couldn't send the verification email. Please retry sending it.",
      { cause },
    );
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
    return res.status(400).json({
      message:
        "Enter a name, a valid email address, and a password of at least 8 characters",
    });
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
      message: "Check your email for a verification link",
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        message:
          "An account with this email already exists. If it is unverified, use Resend verification email.",
      });
    }
    if (error.status !== 502 && !error.status) {
      logError("auth.signup_failed", error, { requestId: req.id });
    }
    return res.status(error.status || 500).json({
      message: error.status
        ? error.message
        : "Unable to create your account. Please try again.",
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
    return res
      .status(400)
      .json({ message: "Enter a valid email and its password" });
  }

  try {
    assertEmailConfigured();
    await resendVerificationEmail(email.trim().toLowerCase(), password);
    return res.json({
      message:
        "A new verification email has been sent. Check your inbox and spam folder.",
    });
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
        : "Unable to resend the verification email. Please try again.",
    });
  }
});

router.get("/verify-email", async (req, res) => {
  if (typeof req.query.token !== "string" || !req.query.token) {
    return res.status(400).json({ message: "Verification token is required" });
  }

  try {
    const user = await verifyEmail(req.query.token);
    if (!user)
      return res
        .status(400)
        .json({ message: "Invalid or expired verification link" });
    return res.json({ message: "Email verified successfully" });
  } catch (error) {
    logError("auth.email_verification_failed", error, { requestId: req.id });
    return res.status(500).json({ message: "Unable to verify email" });
  }
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ message: "Email and password are required" });
  }

  try {
    const result = await loginUser(email.trim().toLowerCase(), password);
    return res.json(result);
  } catch (error) {
    if (!error.status)
      logError("auth.login_failed", error, { requestId: req.id });
    return res.status(error.status || 500).json({
      message: error.status ? error.message : "Unable to log in",
    });
  }
});

router.post("/google", async (req, res) => {
  if (typeof req.body?.token !== "string") {
    return res.status(400).json({ message: "Google credential is required" });
  }

  try {
    const result = await googleLogin(req.body.token);
    return res.json(result);
  } catch (error) {
    if (!error.status)
      logError("auth.google_signin_failed", error, { requestId: req.id });
    return res.status(error.status || 500).json({
      message: error.status ? error.message : "Unable to sign in with Google",
    });
  }
});

module.exports = router;
