const express = require("express");
const { executeQuery } = require("../config/database-connection");
const MESSAGES = require("../constants/messages");
const QUERIES = require("../queries");

const router = express.Router();

const redirectToLinkPage = (res, page) => {
  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
  return res.redirect(302, `${frontendUrl.replace(/\/+$/, "")}/${page}`);
};

router.get("/:code", async (req, res) => {
  if (!/^[A-Za-z0-9_-]{1,16}$/.test(req.params.code)) {
    return redirectToLinkPage(res, "link-invalid");
  }

  try {
    const trackedResult = await executeQuery(
      QUERIES.TRACK_ACTIVE_USER_SHORT_URL_CLICK,
      [req.params.code],
    );

    if (trackedResult.rows[0]) return res.redirect(302, trackedResult.rows[0].original_url);

    const result = await executeQuery(
      QUERIES.FIND_SHORT_URL_BY_CODE,
      [req.params.code],
    );
    const link = result.rows[0];

    if (!link) return redirectToLinkPage(res, "link-invalid");
    if (!link.is_active) return redirectToLinkPage(res, "link-disabled");

    return res.redirect(302, link.original_url);
  } catch (error) {
    console.error("Short URL redirect failed:", error.message);
    return res.status(500).send(MESSAGES.REDIRECT.OPEN_FAILED);
  }
});

module.exports = router;
