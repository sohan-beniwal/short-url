import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import client from "../api/client";
import { useShortUrl } from "../hooks/useShortUrl";

type ManagedLink = {
  id: number;
  shortCode: string;
  shortUrl: string;
  originalUrl: string;
  clicks: number;
  isActive: boolean;
  createdAt: string;
};

export default function Home() {
  const [originalUrl, setOriginalUrl] = useState("");
  const [links, setLinks] = useState<ManagedLink[]>([]);
  const [linksError, setLinksError] = useState("");
  const [copyState, setCopyState] = useState("");
  const [signedIn, setSignedIn] = useState(Boolean(localStorage.getItem("token")));
  const { createShortUrl, shortUrl, loading, error } = useShortUrl();

  const loadLinks = useCallback(async () => {
    if (!localStorage.getItem("token")) {
      return;
    }
    try {
      const response = await client.get<ManagedLink[]>("/shorturl");
      setLinks(response.data);
      setLinksError("");
    } catch {
      setLinksError("Your links could not be loaded. Please sign in again.");
    }
  }, []);

  useEffect(() => {
    let active = true;
    if (localStorage.getItem("token")) {
      client.get<ManagedLink[]>("/shorturl")
        .then((response) => {
          if (!active) return;
          setLinks(response.data);
          setLinksError("");
        })
        .catch(() => {
          if (active) setLinksError("Your links could not be loaded. Please sign in again.");
        });
    }
    const handleAuthChange = () => {
      const authenticated = Boolean(localStorage.getItem("token"));
      setSignedIn(authenticated);
      if (authenticated) {
        loadLinks();
      } else {
        setLinks([]);
      }
    };
    window.addEventListener("auth-change", handleAuthChange);
    return () => {
      active = false;
      window.removeEventListener("auth-change", handleAuthChange);
    };
  }, [loadLinks]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = await createShortUrl(originalUrl);
    if (result && localStorage.getItem("token")) loadLinks();
  };

  const toggleLink = async (link: ManagedLink) => {
    setLinksError("");
    try {
      await client.patch(`/shorturl/${link.id}`, { isActive: !link.isActive });
      setLinks((current) =>
        current.map((item) => item.id === link.id ? { ...item, isActive: !item.isActive } : item),
      );
    } catch {
      setLinksError("That link could not be updated. Please try again.");
    }
  };

  const copyLink = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopyState(value);
      window.setTimeout(() => setCopyState(""), 1800);
    } catch {
      setCopyState("");
    }
  };

  return (
    <main>
      <section className="hero-section">
        <div className="hero-copy">
          <span className="eyebrow"><span className="eyebrow-dot" /> LINKS, MADE SIMPLE</span>
          <h1>Short links.<br /><span>Big possibilities.</span></h1>
          <p>Make every character count. Create a clean, memorable link in seconds.</p>
        </div>
        <div className="shorten-card">
          <div className="card-heading">
            <div className="link-icon" aria-hidden="true">↗</div>
            <div><h2>Shorten a link</h2><p>Paste a long URL to get started</p></div>
          </div>
          <form className="shorten-form" onSubmit={submit}>
            <label htmlFor="url-input">Destination URL</label>
            <div className="url-input-wrap">
              <span aria-hidden="true">↗</span>
              <input
                id="url-input"
                type="url"
                placeholder="https://example.com/your-very-long-link"
                value={originalUrl}
                onChange={(event) => setOriginalUrl(event.target.value)}
                required
              />
            </div>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="button button-primary button-wide" disabled={loading}>
              {loading ? <><span className="spinner" /> Creating your link…</> : <>Create short link <span aria-hidden="true">→</span></>}
            </button>
          </form>
          {shortUrl && (
            <div className="result-box" role="status">
              <div><span className="result-label">YOUR SHORT LINK</span><a href={shortUrl} target="_blank" rel="noreferrer">{shortUrl}</a></div>
              <button className="button button-copy" onClick={() => copyLink(shortUrl)}>{copyState === shortUrl ? "Copied!" : "Copy"}</button>
            </div>
          )}
          <p className="privacy-note"><span aria-hidden="true">✦</span> Free to use. No account needed.</p>
        </div>
        <div className="hero-orb orb-one" />
        <div className="hero-orb orb-two" />
      </section>

      <section className="features" aria-label="Features">
        <div className="feature-item"><span className="feature-symbol">↗</span><div><h3>One link, anywhere</h3><p>Short, neat links that are easy to share.</p></div></div>
        <div className="feature-item"><span className="feature-symbol feature-symbol-purple">◷</span><div><h3>Know what connects</h3><p>Sign in to track clicks on your links.</p></div></div>
        <div className="feature-item"><span className="feature-symbol feature-symbol-green">⏻</span><div><h3>You’re in control</h3><p>Pause or reactivate links any time.</p></div></div>
      </section>

      {signedIn && (
        <section className="links-section" id="links">
          <div className="section-title">
            <div><span className="eyebrow">YOUR WORKSPACE</span><h2>Your links</h2></div>
            <span className="link-count">{links.length} {links.length === 1 ? "link" : "links"}</span>
          </div>
          {linksError && <p className="form-error" role="alert">{linksError}</p>}
          {links.length ? (
            <div className="links-list">
              {links.map((link) => (
                <article className={`link-row ${link.isActive ? "" : "link-row-disabled"}`} key={link.id}>
                  <div className="link-row-main">
                    <a className="managed-short-link" href={link.isActive ? link.shortUrl : undefined} target="_blank" rel="noreferrer">{link.shortUrl}</a>
                    <a className="destination-link" href={link.originalUrl} target="_blank" rel="noreferrer">{link.originalUrl}</a>
                  </div>
                  <div className="link-row-stats">
                    <span className="click-stat"><strong>{link.clicks}</strong> {link.clicks === 1 ? "click" : "clicks"}</span>
                    <span className={`link-status ${link.isActive ? "is-active" : "is-paused"}`}>{link.isActive ? "Active" : "Paused"}</span>
                    <button className="button button-toggle" onClick={() => toggleLink(link)} aria-label={`${link.isActive ? "Disable" : "Enable"} ${link.shortUrl}`}>{link.isActive ? "Pause" : "Enable"}</button>
                    <button className="icon-button" onClick={() => copyLink(link.shortUrl)} aria-label="Copy short link">{copyState === link.shortUrl ? "✓" : "▢"}</button>
                  </div>
                </article>
              ))}
            </div>
          ) : !linksError ? (
            <div className="empty-state"><span className="empty-icon">↗</span><h3>Your links will show up here</h3><p>Create a short link above while signed in to see click counts and manage its status.</p></div>
          ) : null}
        </section>
      )}

      <footer className="page-footer"><span className="footer-brand"><span className="brand-mark">s.</span> ShortURL</span><span>Make your links go further.</span></footer>
    </main>
  );
}
