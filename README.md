# ShortURL

ShortURL turns long URLs into shareable links. Anyone can create a short link; signed-in users can manage their own links and see click counts.

## Run locally

1. Start PostgreSQL and create a database.
2. In `backend`, copy `.env.example` to `.env`, then set `DATABASE_URL` and a long random `JWT_SECRET`. Set the SMTP values to enable email/password account registration; Google sign-in is optional.
3. Install and start the backend:

   ```sh
   cd backend
   npm install
   npm run dev
   ```

   The backend creates its `users` and `urls` tables when it starts.
4. In a separate terminal, install and start the frontend:

   ```sh
   cd frontend
   npm install
   npm run dev
   ```

   Open the Vite URL (normally `http://localhost:5173`). The dev server proxies `/api` to the backend on port `5000`.

Set `SHORT_URL_BASE_URL` to the public backend origin when deploying, so generated links point to the redirect service. Set `FRONTEND_URL` to the deployed frontend origin for CORS and verification links. For a separate frontend/API deployment, set `VITE_API_URL` to the API base URL ending in `/api`.

Guest links can redirect but are not listed or counted. Signed-in users can pause and reactivate their own links. Visiting a paused or invalid short link opens a branded status page.

Email signup requires the SMTP settings above. Verification emails include branded HTML and a plain-text alternative. `EMAIL_REPLY_TO` is optional and defaults to `EMAIL_FROM`. The sender avatar shown by some inboxes is configured through the sending mailbox or domain, not the email body. If verification email delivery fails, the pending account is retained; use the resend-verification action to send another message. Duplicate signup requests do not send email. Every `/api` request is logged as a structured JSON line with its timestamp, request ID, method, path, status, duration, and sanitized error details when it fails. Server-error responses include an `X-Request-Id` to correlate a report with backend logs. Request bodies, passwords, and verification-token query strings are not logged.

Use `GET /api/health` to check that the deployed API is reachable.

## Code organization

Backend SQL statements are named in `backend/src/queries.js`. Backend API messages and frontend fallback messages live in their respective constants files. Use `executeQuery` for a single statement and `executeTransaction` when multiple database operations must commit or roll back together. Keep external operations such as sending email outside database transactions.
