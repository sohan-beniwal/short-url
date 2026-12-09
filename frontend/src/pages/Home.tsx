import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import QRCode from "qrcode";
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

const addBrandMarkToQr = (dataUrl: string) =>
  new Promise<string>((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext("2d");

      if (!context) {
        reject(new Error("Unable to prepare the branded QR code"));
        return;
      }

      context.drawImage(image, 0, 0);

      const center = canvas.width / 2;
      const backgroundSize = Math.round(canvas.width * 0.27);
      const logoSize = Math.round(canvas.width * 0.175);

      context.fillStyle = "#ffffff";
      context.fillRect(
        center - backgroundSize / 2,
        center - backgroundSize / 2,
        backgroundSize,
        backgroundSize,
      );

      context.fillStyle = "#6b5ce7";
      context.beginPath();
      context.roundRect(
        center - logoSize / 2,
        center - logoSize / 2,
        logoSize,
        logoSize,
        Math.round(canvas.width * 0.03),
      );
      context.fill();

      context.fillStyle = "#ffffff";
      context.font = `800 ${Math.round(canvas.width * 0.11)}px Manrope, Arial, sans-serif`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText("s.", center, center + 1);

      resolve(canvas.toDataURL("image/png"));
    };
    image.onerror = () => reject(new Error("Unable to load the QR code image"));
    image.src = dataUrl;
  });

export default function Home() {
  const [originalUrl, setOriginalUrl] = useState("");
  const [customCode, setCustomCode] = useState("");
  const [links, setLinks] = useState<ManagedLink[]>([]);
  const [linksError, setLinksError] = useState("");
  const [copyState, setCopyState] = useState("");
  const [qrCode, setQrCode] = useState<{ shortCode: string; shortUrl: string; dataUrl: string } | null>(null);
  const [qrError, setQrError] = useState("");
  const [signedIn, setSignedIn] = useState(Boolean(localStorage.getItem("token")));
  const { createShortUrl, shortUrl, loading, error } = useShortUrl();

  useEffect(() => {
    if (!qrCode) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setQrCode(null);
    };

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [qrCode]);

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
    const result = await createShortUrl(
      originalUrl,
      signedIn && customCode.trim() ? customCode.trim() : undefined,
    );
    if (result) {
      setCustomCode("");
      if (localStorage.getItem("token")) loadLinks();
    }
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

  const showQrCode = async (link: ManagedLink) => {
    setQrCode(null);
    setQrError("");
    try {
      const qrDataUrl = await QRCode.toDataURL(link.shortUrl, {
        width: 960,
        margin: 2,
        errorCorrectionLevel: "H",
        color: { dark: "#25283b", light: "#ffffff" },
      });
      const dataUrl = await addBrandMarkToQr(qrDataUrl);
      setQrCode({ shortCode: link.shortCode, shortUrl: link.shortUrl, dataUrl });
    } catch {
      setQrError("Could not generate a QR code. Please try again.");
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
            {signedIn && (
              <div className="custom-code-field">
                <label htmlFor="custom-code-input">Custom short code (optional)</label>
                <input
                  id="custom-code-input"
                  type="text"
                  placeholder="my-link"
                  value={customCode}
                  onChange={(event) => setCustomCode(event.target.value)}
                  maxLength={16}
                  pattern="[A-Za-z0-9_-]+"
                  title="Use 1–16 letters, numbers, hyphens, or underscores"
                />
                <span>Use 1–16 letters, numbers, hyphens, or underscores.</span>
              </div>
            )}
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
          {qrError && <p className="form-error" role="alert">{qrError}</p>}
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
                    <button
                      className="icon-button"
                      onClick={() => copyLink(link.shortUrl)}
                      aria-label={copyState === link.shortUrl ? "Link copied" : "Copy short link"}
                      title={copyState === link.shortUrl ? "Copied!" : "Copy short link"}
                    >
                      {copyState === link.shortUrl ? (
                        <span aria-hidden="true">✓</span>
                      ) : (
                        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
                          <rect x="7" y="6" width="9" height="11" rx="1.5" />
                          <path d="M13 6V4.5A1.5 1.5 0 0 0 11.5 3h-7A1.5 1.5 0 0 0 3 4.5v9A1.5 1.5 0 0 0 4.5 15H7" />
                        </svg>
                      )}
                    </button>
                    <button
                      className="icon-button"
                      onClick={() => showQrCode(link)}
                      aria-label={`Generate QR code for ${link.shortUrl}`}
                      title="Show QR code"
                    >
                      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
                        <path
                          d="M2.5 2.5h6v6h-6zM11.5 2.5h6v6h-6zM2.5 11.5h6v6h-6zM11.5 11.5h2v2h-2zM15.5 11.5h2v2h-2zM15.5 15.5h2v2h-2zM11.5 15.5h2v2h-2z"
                          fill="currentColor"
                          stroke="none"
                        />
                      </svg>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : !linksError ? (
            <div className="empty-state"><span className="empty-icon">↗</span><h3>Your links will show up here</h3><p>Create a short link above while signed in to see click counts and manage its status.</p></div>
          ) : null}
        </section>
      )}

      {qrCode && (
        <div className="qr-modal-backdrop">
          <section className="qr-modal" role="dialog" aria-modal="true" aria-labelledby="qr-modal-title">
            <button className="qr-modal-close" onClick={() => setQrCode(null)} aria-label="Close QR code dialog">×</button>
            <span className="eyebrow">YOUR LINK</span>
            <h2 id="qr-modal-title">QR code</h2>
            <p className="qr-modal-url">{qrCode.shortUrl}</p>
            <img className="qr-modal-image" src={qrCode.dataUrl} alt={`QR code for ${qrCode.shortUrl}`} />
            <a
              className="button button-primary qr-download"
              href={qrCode.dataUrl}
              download={`shorturl-${qrCode.shortCode}-qr.png`}
            >
              Download QR code
            </a>
          </section>
        </div>
      )}

      <footer className="page-footer"><span className="footer-brand"><span className="brand-mark">s.</span> ShortURL</span><span>Make your links go further.</span></footer>
    </main>
  );
}
