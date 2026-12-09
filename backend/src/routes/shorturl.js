const crypto = require("crypto");
const express = require("express");
const { executeQuery } = require("../config/database-connection");
const { optionalAuth, requireAuth } = require("../auth/require-auth");
const MESSAGES = require("../constants/messages");
const QUERIES = require("../queries");

const router = express.Router();

const makeShortUrl = (req, code) => {
  const baseUrl = process.env.SHORT_URL_BASE_URL || `${req.protocol}://${req.get("host")}`;
  return `${baseUrl.replace(/\/+$/, "")}/${code}`;
};

router.post("/shorturl", optionalAuth, async (req, res) => {
  const originalUrl = req.body?.originalUrl;
  const customCode = req.body?.customCode;
  let parsedUrl;

  if (customCode !== undefined) {
    if (!req.user) {
      return res.status(401).json({ message: MESSAGES.LINKS.SIGN_IN_TO_CHOOSE_CUSTOM_CODE });
    }

    if (
      typeof customCode !== "string" ||
      customCode.length < 1 ||
      customCode.length > 16 ||
      !/^[A-Za-z0-9_-]+$/.test(customCode)
    ) {
      return res.status(400).json({ message: MESSAGES.LINKS.CUSTOM_CODE_FORMAT });
    }
  }

  try {
    parsedUrl = new URL(originalUrl);
  } catch {
    return res.status(400).json({ message: MESSAGES.LINKS.INVALID_URL });
  }

  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    return res.status(400).json({ message: MESSAGES.LINKS.HTTP_ONLY });
  }

  try {
    if (customCode !== undefined) {
      const result = await executeQuery(
        QUERIES.INSERT_SHORT_URL,
        [customCode, parsedUrl.toString(), req.user.id],
      );

      if (!result.rows[0]) {
        return res.status(409).json({ message: MESSAGES.LINKS.CUSTOM_CODE_TAKEN });
      }

      return res.status(201).json({
        shortUrl: makeShortUrl(req, customCode),
        shortCode: customCode,
      });
    }

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const code = crypto.randomBytes(6).toString("base64url");
      const result = await executeQuery(
        QUERIES.INSERT_SHORT_URL,
        [code, parsedUrl.toString(), req.user?.id || null],
      );

      if (result.rows[0]) {
        return res.status(201).json({
          shortUrl: makeShortUrl(req, code),
          shortCode: code,
        });
      }
    }

    return res.status(503).json({ message: MESSAGES.LINKS.UNIQUE_CODE_FAILURE });
  } catch (error) {
    console.error("Short URL creation failed:", error.message);
    return res.status(500).json({ message: MESSAGES.LINKS.CREATE_FAILED });
  }
});

router.get("/shorturl", requireAuth, async (req, res) => {
  try {
    const result = await executeQuery(
      QUERIES.FIND_USER_SHORT_URLS,
      [req.user.id],
    );

    return res.json(
      result.rows.map((url) => ({
        id: url.id,
        shortCode: url.short_code,
        shortUrl: makeShortUrl(req, url.short_code),
        originalUrl: url.original_url,
        clicks: url.clicks,
        isActive: url.is_active,
        createdAt: url.created_at,
      })),
    );
  } catch (error) {
    console.error("Loading short URLs failed:", error.message);
    return res.status(500).json({ message: MESSAGES.LINKS.LOAD_FAILED });
  }
});

router.patch("/shorturl/:id", requireAuth, async (req, res) => {
  if (typeof req.body?.isActive !== "boolean") {
    return res.status(400).json({ message: MESSAGES.LINKS.IS_ACTIVE_BOOLEAN });
  }

  try {
    const result = await executeQuery(
      QUERIES.UPDATE_USER_SHORT_URL_STATUS,
      [req.body.isActive, req.params.id, req.user.id],
    );

    if (!result.rows[0]) {
      return res.status(404).json({ message: MESSAGES.LINKS.LINK_NOT_FOUND });
    }

    return res.json({
      id: result.rows[0].id,
      isActive: result.rows[0].is_active,
    });
  } catch (error) {
    console.error("Updating short URL failed:", error.message);
    return res.status(500).json({ message: MESSAGES.LINKS.UPDATE_FAILED });
  }
});

module.exports = router;
