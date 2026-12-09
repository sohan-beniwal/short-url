const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);

const createVerificationEmail = ({ name, verificationUrl }) => {
  const safeName = escapeHtml(name);
  const safeUrl = escapeHtml(verificationUrl);

  return {
    subject: "Verify your ShortURL account",
    text: [
      `Hi ${name},`,
      "",
      "Thanks for creating a ShortURL account. Verify your email address to get started:",
      verificationUrl,
      "",
      "If you didn't create this account, you can ignore this email.",
      "",
      "ShortURL | Make your links go further.",
    ].join("\n"),
    html: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light">
    <title>Verify your ShortURL account</title>
  </head>
  <body style="margin:0;padding:0;background:#f4f5fb;font-family:Arial,Helvetica,sans-serif;color:#292d3b;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">
      Confirm your email address to get started with ShortURL.
    </div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f4f5fb;">
      <tr>
        <td align="center" style="padding:36px 16px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background:#ffffff;border:1px solid #e8e9f1;border-radius:16px;">
            <tr>
              <td style="padding:30px 36px 0;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td width="42" height="42" align="center" valign="middle" style="width:42px;height:42px;border-radius:12px;background:#6b5ce7;color:#ffffff;font-size:23px;font-weight:800;letter-spacing:-1px;">s.</td>
                    <td style="padding-left:11px;color:#292d3b;font-size:19px;font-weight:800;letter-spacing:-0.5px;">ShortURL</td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:32px 36px 36px;">
                <p style="margin:0 0 10px;color:#7771c9;font-size:11px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;">One quick step</p>
                <h1 style="margin:0 0 16px;color:#292d3b;font-size:28px;line-height:1.25;letter-spacing:-0.7px;">Verify your email</h1>
                <p style="margin:0 0 12px;color:#52596b;font-size:15px;line-height:1.7;">Hi ${safeName},</p>
                <p style="margin:0 0 25px;color:#737b8d;font-size:14px;line-height:1.75;">Thanks for creating a ShortURL account. Confirm your email address to finish setting up your account and start managing your links.</p>
                <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td align="center" style="border-radius:9px;background:#6b5ce7;">
                      <a href="${safeUrl}" style="display:inline-block;padding:14px 23px;border:1px solid #6b5ce7;border-radius:9px;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;">Verify email address</a>
                    </td>
                  </tr>
                </table>
                <p style="margin:25px 0 7px;color:#737b8d;font-size:12px;line-height:1.6;">If the button doesn’t work, copy and paste this link into your browser:</p>
                <p style="margin:0;overflow-wrap:anywhere;font-size:12px;line-height:1.7;"><a href="${safeUrl}" style="color:#5d51d3;text-decoration:underline;">${safeUrl}</a></p>
                <p style="margin:24px 0 0;padding-top:18px;border-top:1px solid #eceef3;color:#969baa;font-size:12px;line-height:1.7;">If you didn’t create a ShortURL account, you can safely ignore this email.</p>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:19px 24px;border-top:1px solid #eceef3;color:#9298a6;font-size:11px;line-height:1.7;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 auto 7px;">
                  <tr>
                    <td width="25" height="25" align="center" valign="middle" style="width:25px;height:25px;border-radius:7px;background:#6b5ce7;color:#ffffff;font-size:15px;font-weight:800;letter-spacing:-1px;">s.</td>
                    <td style="padding-left:7px;color:#737988;font-size:12px;font-weight:700;">ShortURL</td>
                  </tr>
                </table>
                Make your links go further.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`,
  };
};

module.exports = { createVerificationEmail };
