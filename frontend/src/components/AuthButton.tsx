import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

export default function AuthButtons() {
  const navigate = useNavigate();
  const [signedIn, setSignedIn] = useState(Boolean(localStorage.getItem("token")));

  useEffect(() => {
    const updateAuth = () => setSignedIn(Boolean(localStorage.getItem("token")));
    window.addEventListener("auth-change", updateAuth);
    return () => window.removeEventListener("auth-change", updateAuth);
  }, []);

  const logout = () => {
    localStorage.removeItem("token");
    window.dispatchEvent(new Event("auth-change"));
    navigate("/");
  };

  return (
    <header className="topbar">
      <Link to="/" className="brand" aria-label="ShortURL home">
        <span className="brand-mark">s.</span>
        <span>ShortURL</span>
      </Link>
      <nav className="topbar-actions" aria-label="Account">
        {signedIn ? (
          <>
            <a className="nav-link" href="/#links">My links</a>
            <button className="button button-quiet" onClick={logout}>Sign out</button>
          </>
        ) : (
          <>
            <button className="button button-quiet" onClick={() => navigate("/login")}>Log in</button>
            <button className="button button-small" onClick={() => navigate("/signup")}>Create account</button>
          </>
        )}
      </nav>
    </header>
  );
}
