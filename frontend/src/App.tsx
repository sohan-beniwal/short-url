import { useState } from "react";
import { useShortUrl } from "./hooks/useShortUrl";

function App() {
  const [url, setUrl] = useState("");

  const { createShortUrl, shortUrl, loading, error } = useShortUrl();

  const handleSubmit = () => {
    createShortUrl(url);
  };

  return (
    <div>
      <h1>Short URL</h1>

      <input
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="Enter URL"
      />

      <button onClick={handleSubmit}>
        {loading ? "Creating..." : "Shorten"}
      </button>

      {shortUrl && (
        <p>
          Result:
          <a href={shortUrl} target="_blank">
            {shortUrl}
          </a>
        </p>
      )}

      {error && <p>{error}</p>}
    </div>
  );
}

export default App;
