const crypto = require("crypto");
const express = require("express");
const { executeQuery } = require("../config/database-connection");
const { optionalAuth, requireAuth } = require("../auth/require-auth");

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
      return res.status(401).json({ message: "Sign in to choose a custom short code" });
    }

    if (
      typeof customCode !== "string" ||
      customCode.length < 1 ||
      customCode.length > 16 ||
      !/^[A-Za-z0-9_-]+$/.test(customCode)
    ) {
      return res.status(400).json({
        message: "Custom codes must be 1–16 characters and use only letters, numbers, hyphens, or underscores",
      });
    }
  }

  try {
    parsedUrl = new URL(originalUrl);
  } catch {
    return res.status(400).json({ message: "Enter a valid URL starting with http:// or https://" });
  }

  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    return res.status(400).json({ message: "Only HTTP and HTTPS links can be shortened" });
  }

  try {
    if (customCode !== undefined) {
      const result = await executeQuery(
        `INSERT INTO urls (short_code, original_url, user_id)
         VALUES ($1, $2, $3)
         ON CONFLICT (short_code) DO NOTHING
         RETURNING short_code`,
        [customCode, parsedUrl.toString(), req.user.id],
      );

      if (!result.rows[0]) {
        return res.status(409).json({ message: "That custom short code is already taken" });
      }

      return res.status(201).json({
        shortUrl: makeShortUrl(req, customCode),
        shortCode: customCode,
      });
    }

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const code = crypto.randomBytes(6).toString("base64url");
      const result = await executeQuery(
        `INSERT INTO urls (short_code, original_url, user_id)
         VALUES ($1, $2, $3)
         ON CONFLICT (short_code) DO NOTHING
         RETURNING short_code`,
        [code, parsedUrl.toString(), req.user?.id || null],
      );

      if (result.rows[0]) {
        return res.status(201).json({
          shortUrl: makeShortUrl(req, code),
          shortCode: code,
        });
      }
    }

    return res.status(503).json({ message: "Unable to generate a unique short link. Please try again." });
  } catch (error) {
    console.error("Short URL creation failed:", error.message);
    return res.status(500).json({ message: "Unable to create the short link" });
  }
});

router.get("/shorturl", requireAuth, async (req, res) => {
  try {
    const result = await executeQuery(
      `SELECT id, short_code, original_url, clicks, is_active, created_at
       FROM urls
       WHERE user_id = $1
       ORDER BY created_at DESC`,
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
    return res.status(500).json({ message: "Unable to load your links" });
  }
});

router.patch("/shorturl/:id", requireAuth, async (req, res) => {
  if (typeof req.body?.isActive !== "boolean") {
    return res.status(400).json({ message: "isActive must be a boolean" });
  }

  try {
    const result = await executeQuery(
      `UPDATE urls
       SET is_active = $1
       WHERE id = $2 AND user_id = $3
       RETURNING id, is_active`,
      [req.body.isActive, req.params.id, req.user.id],
    );

    if (!result.rows[0]) {
      return res.status(404).json({ message: "Link not found" });
    }

    return res.json({
      id: result.rows[0].id,
      isActive: result.rows[0].is_active,
    });
  } catch (error) {
    console.error("Updating short URL failed:", error.message);
    return res.status(500).json({ message: "Unable to update this link" });
  }
});

module.exports = router;
