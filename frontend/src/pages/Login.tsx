import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import axios from "axios";
import client from "../api/client";
import { useAuth } from "../hooks/useAuth";

export default function Login() {
  const { login, loading, error } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [googleError, setGoogleError] = useState("");
  const navigate = useNavigate();
  const hasGoogleLogin = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = await login(email, password);
    if (result) {
      window.dispatchEvent(new Event("auth-change"));
      navigate("/");
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <span className="eyebrow">WELCOME BACK</span>
        <h1>Log in to your account</h1>
        <p className="auth-description">Manage your links and see how they perform.</p>
        <form className="auth-form" onSubmit={submit}>
          <label>Email address<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
          <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary button-wide" disabled={loading}>
            {loading ? "Logging in…" : "Log in"}
          </button>
        </form>
        {hasGoogleLogin && (
          <>
            <div className="auth-divider"><span>or</span></div>
            <div className="google-login">
              <GoogleLogin
                onSuccess={async (response) => {
                  if (!response.credential) {
                    setGoogleError("Google did not return a credential.");
                    return;
                  }
                  try {
                    const result = await client.post("/auth/google", { token: response.credential });
                    localStorage.setItem("token", result.data.token);
                    window.dispatchEvent(new Event("auth-change"));
                    navigate("/");
                  } catch (requestError) {
                    setGoogleError(
                      axios.isAxiosError<{ message?: string }>(requestError)
                        ? requestError.response?.data?.message || "Google sign in failed. Please try again."
                        : "Google sign in failed. Please try again.",
                    );
                  }
                }}
                onError={() => setGoogleError("Google sign in failed. Please try again.")}
              />
            </div>
            {googleError && <p className="form-error" role="alert">{googleError}</p>}
          </>
        )}
        <p className="auth-footer">New here? <Link to="/signup">Create an account</Link></p>
      </section>
    </main>
  );
}
