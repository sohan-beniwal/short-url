import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export default function Signup() {
  const { signup, resendVerification, loading, error } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [canResend, setCanResend] = useState(false);
  const [resendSent, setResendSent] = useState(false);
  const [loadingAction, setLoadingAction] = useState<"signup" | "resend" | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setCanResend(false);
    setResendSent(false);
    setLoadingAction("signup");
    try {
      const result = await signup(name, email, password);
      if (result) {
        setMessage(result.message);
      } else {
        setCanResend(true);
      }
    } finally {
      setLoadingAction(null);
    }
  };

  const resend = async () => {
    setMessage("");
    setLoadingAction("resend");
    try {
      const result = await resendVerification(email, password);
      if (result) {
        setMessage(result.message);
        setResendSent(true);
      }
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <span className="eyebrow">GET STARTED</span>
        <h1>Create your account</h1>
        <p className="auth-description">Sign up to manage links and track clicks.</p>
        <form className="auth-form" onSubmit={submit}>
          <label>Your name<input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required /></label>
          <label>Email address<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
          <label>Password<input type="password" autoComplete="new-password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} required /><small>Use at least 8 characters.</small></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          {message && <p className="form-success" role="status">{message}</p>}
          {canResend && (
            <button
              className="button button-quiet button-wide"
              type="button"
              onClick={resend}
              disabled={(loading && loadingAction === "resend") || resendSent}
              aria-busy={loading && loadingAction === "resend"}
            >
              {loading && loadingAction === "resend"
                ? "Sending verification email…"
                : resendSent
                  ? "Verification email sent"
                  : "Resend verification email"}
            </button>
          )}
          <button className="button button-primary button-wide" disabled={loading}>
            {loading && loadingAction === "signup" ? "Creating account…" : "Create account"}
          </button>
        </form>
        <p className="auth-footer">Already have an account? <Link to="/login">Log in</Link></p>
      </section>
    </main>
  );
}
