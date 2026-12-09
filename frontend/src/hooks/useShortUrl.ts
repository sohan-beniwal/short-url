import { useState } from "react";
import client from "../api/client";

export const useShortUrl = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shortUrl, setShortUrl] = useState("");

  const createShortUrl = async (originalUrl: string, customCode?: string) => {
    setLoading(true);
    setError(null);
    setShortUrl("");

    try {
      const response = await client.post("/shorturl", { originalUrl, customCode });
      setShortUrl(response.data.shortUrl);
      return response.data as { shortUrl: string; shortCode: string };
    } catch (requestError) {
      const message =
        typeof requestError === "object" &&
        requestError !== null &&
        "response" in requestError &&
        requestError.response &&
        typeof requestError.response === "object" &&
        "data" in requestError.response &&
        requestError.response.data &&
        typeof requestError.response.data === "object" &&
        "message" in requestError.response.data
          ? String(requestError.response.data.message)
          : "Unable to create your link. Please try again.";
      setError(message);
      return undefined;
    } finally {
      setLoading(false);
    }
  };

  return { createShortUrl, shortUrl, loading, error };
};
