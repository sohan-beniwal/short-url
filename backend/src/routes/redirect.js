const express = require("express");
const { executeQuery } = require("../config/database-connection");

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
      `UPDATE urls
       SET clicks = clicks + 1
       WHERE short_code = $1 AND is_active = TRUE AND user_id IS NOT NULL
       RETURNING original_url`,
      [req.params.code],
    );

    if (trackedResult.rows[0]) return res.redirect(302, trackedResult.rows[0].original_url);

    const result = await executeQuery(
      "SELECT original_url, is_active FROM urls WHERE short_code = $1",
      [req.params.code],
    );
    const link = result.rows[0];

    if (!link) return redirectToLinkPage(res, "link-invalid");
    if (!link.is_active) return redirectToLinkPage(res, "link-disabled");

    return res.redirect(302, link.original_url);
  } catch (error) {
    console.error("Short URL redirect failed:", error.message);
    return res.status(500).send("Unable to open this short link");
  }
});

module.exports = router;
