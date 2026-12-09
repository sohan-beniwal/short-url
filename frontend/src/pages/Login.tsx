import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import client from "../api/client";
import { getApiErrorMessage } from "../api/errors";
import { ERROR_CODES } from "../constants/errorCodes";
import { ERROR_MESSAGES } from "../constants/messages";
import { useAuth } from "../hooks/useAuth";

export default function Login() {
  const { login, resendVerification, loading, error, errorCode } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [googleError, setGoogleError] = useState("");
  const [resendSent, setResendSent] = useState(false);
  const [resendMessage, setResendMessage] = useState("");
  const navigate = useNavigate();
  const hasGoogleLogin = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);
  const unverifiedLogin = errorCode === ERROR_CODES.emailNotVerified;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (unverifiedLogin) return;
    const result = await login(email, password);
    if (result) {
      window.dispatchEvent(new Event("auth-change"));
      navigate("/");
    }
  };

  const resend = async () => {
    setResendMessage("");
    const result = await resendVerification(email, password);
    if (result) {
      setResendSent(true);
      setResendMessage(result.message);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <span className="eyebrow">WELCOME BACK</span>
        <h1>Log in to your account</h1>
        <p className="auth-description">Manage your links and see how they perform.</p>
        <form className="auth-form" onSubmit={submit}>
          <label>Email address<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} readOnly={unverifiedLogin} required /></label>
          <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} readOnly={unverifiedLogin} required /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          {unverifiedLogin ? (
            <>
              {resendMessage && <p className="form-success" role="status">{resendMessage}</p>}
              <button
                className="button button-primary button-wide"
                type="button"
                onClick={resend}
                disabled={loading || resendSent}
              >
                {loading ? "Sending verification email…" : resendSent ? "Verification email sent" : "Resend verification email"}
              </button>
            </>
          ) : (
            <button className="button button-primary button-wide" disabled={loading}>
              {loading ? "Logging in…" : "Log in"}
            </button>
          )}
        </form>
        {hasGoogleLogin && !unverifiedLogin && (
          <>
            <div className="auth-divider"><span>or</span></div>
            <div className="google-login">
              <GoogleLogin
                onSuccess={async (response) => {
                  if (!response.credential) {
                    setGoogleError(ERROR_MESSAGES.auth.googleCredentialMissing);
                    return;
                  }
                  try {
                    const result = await client.post("/auth/google", { token: response.credential });
                    localStorage.setItem("token", result.data.token);
                    window.dispatchEvent(new Event("auth-change"));
                    navigate("/");
                  } catch (requestError) {
                    setGoogleError(
                      getApiErrorMessage(requestError, ERROR_MESSAGES.auth.googleSignInFailed),
                    );
                  }
                }}
                onError={() => setGoogleError(ERROR_MESSAGES.auth.googleSignInFailed)}
              />
            </div>
            {googleError && <p className="form-error" role="alert">{googleError}</p>}
          </>
        )}
        {!unverifiedLogin && <p className="auth-footer">New here? <Link to="/signup">Create an account</Link></p>}
      </section>
    </main>
  );
}
