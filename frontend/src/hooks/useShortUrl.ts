import { useState } from "react";
import client from "../api/client";
import { getApiErrorMessage } from "../api/errors";
import { ERROR_MESSAGES } from "../constants/messages";

export const useShortUrl = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shortUrl, setShortUrl] = useState("");

  const createShortUrl = async (originalUrl: string, customCode?: string) => {
    setLoading(true);
    setError(null);
    setShortUrl("");

    try {
      const response = await client.post<{ shortUrl: string; shortCode: string }>(
        "/shorturl",
        { originalUrl, customCode },
      );
      setShortUrl(response.data.shortUrl);
      return response.data;
    } catch (requestError) {
      const message = getApiErrorMessage(requestError, ERROR_MESSAGES.links.createFailed);
      setError(message);
      return undefined;
    } finally {
      setLoading(false);
    }
  };

  return { createShortUrl, shortUrl, loading, error };
};
