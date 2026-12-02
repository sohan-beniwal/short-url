import { Link } from "react-router-dom";

type LinkStatusProps = {
  status: "paused" | "invalid";
};

export default function LinkStatus({ status }: LinkStatusProps) {
  const isPaused = status === "paused";

  return (
    <main className="notice-page">
      <section className="notice-card">
        <div className="notice-icon" aria-hidden="true">
          <svg className="notice-icon-link" viewBox="0 0 512 512">
            <path d="M476.335 35.664v.001c47.554 47.552 47.552 125.365.002 172.918l-101.729 101.73c-60.027 60.025-162.073 42.413-194.762-32.45 35.888-31.191 53.387-21.102 87.58-6.638 20.128 8.512 43.74 3.955 60.08-12.387l99.375-99.371c21.49-21.493 21.492-56.662 0-78.155-21.489-21.488-56.677-21.472-78.151 0l-71.278 71.28c-23.583-11.337-50.118-14.697-75.453-10.07a121.476 121.476 0 0118.767-24.207l82.651-82.65c47.554-47.551 125.365-47.555 172.918-.001zM35.664 476.334l.001.001c47.554 47.552 125.365 47.552 172.917 0l85.682-85.682a121.496 121.496 0 0019.325-25.157c-27.876 6.951-57.764 4.015-83.932-8.805l-70.192 70.19c-21.472 21.471-56.658 21.492-78.149 0-21.492-21.491-21.493-56.658 0-78.149l99.375-99.376c20.363-20.363 61.002-26.435 91.717 1.688 29.729-3.133 41.275-8.812 59.742-26.493-39.398-69.476-137.607-80.013-194.757-22.863L35.664 303.417c-47.552 47.553-47.552 125.364 0 172.917z" />
          </svg>
          <span className={`notice-icon-badge ${isPaused ? "badge-paused" : "badge-invalid"}`}>
            {isPaused ? (
              <svg className="notice-pause-svg" viewBox="0 0 512 512" fillRule="evenodd">
                <path d="M256 0c140.799 0 256 115.2 256 255.999 0 140.8-115.201 255.999-256 255.999S0 396.799 0 255.999C0 115.2 115.201 0 256 0zm-72.857 160.547h41.43c5.531 0 10.054 4.577 10.054 10.055v170.794c0 5.477-4.577 10.054-10.054 10.054h-41.43c-5.477 0-10.053-4.522-10.053-10.054V170.602c0-5.533 4.522-10.055 10.053-10.055zm104.28 0h41.433c5.533 0 10.055 4.568 10.055 10.055v170.794c0 5.487-4.569 10.054-10.055 10.054h-41.433c-5.486 0-10.054-4.522-10.054-10.054V170.602c0-5.533 4.523-10.055 10.054-10.055z" />
              </svg>
            ) : (
              <>
                <i />
                <i />
              </>
            )}
          </span>
        </div>
        <span className="eyebrow">{isPaused ? "SHORTURL LINK STATUS" : "SHORTURL LINK ERROR"}</span>
        <h1>{isPaused ? "This link is paused" : "This link is invalid"}</h1>
        <p>
          {isPaused
            ? "The owner has temporarily disabled this short link, so it can’t be opened right now."
            : "This short link doesn’t exist or may have been removed. Check the address or ask for a new link."}
        </p>
        {isPaused && (
          <div className="notice-hint">
            <span aria-hidden="true">✦</span>
            You can ask the person who shared it to reactivate the link.
          </div>
        )}
        <Link className="button button-primary notice-home-button" to="/">
          Go to ShortURL <span aria-hidden="true">→</span>
        </Link>
        <span className="notice-footer">Short links. Big possibilities.</span>
      </section>
    </main>
  );
}
