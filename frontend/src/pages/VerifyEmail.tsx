import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import axios from "axios";
import client from "../api/client";

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [message, setMessage] = useState(
    token ? "Verifying your email…" : "This verification link is missing its token.",
  );
  const [failed, setFailed] = useState(!token);
  const verificationStarted = useRef(false);

  useEffect(() => {
    if (!token || verificationStarted.current) return;
    verificationStarted.current = true;

    client.get<{ message: string }>("/auth/verify-email", { params: { token } })
      .then((response) => setMessage(response.data.message))
      .catch((error: unknown) => {
        setMessage(
          axios.isAxiosError<{ message?: string }>(error)
            ? error.response?.data?.message || "Email verification failed. Please request a new link."
            : "Email verification failed. Please request a new link.",
        );
        setFailed(true);
      });
  }, [token]);

  return (
    <main className="auth-page">
      <section className="auth-card verify-card">
        <span className={`status-mark ${failed ? "status-error" : "status-success"}`}>{failed ? "!" : "✓"}</span>
        <h1>Email verification</h1>
        <p className={failed ? "form-error" : "auth-description"}>{message}</p>
        {!failed && <Link className="button button-primary button-wide" to="/login">Continue to log in</Link>}
      </section>
    </main>
  );
}
