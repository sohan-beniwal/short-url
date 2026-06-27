import { useState } from "react";
import client from "../api/client";

export const useShortUrl = () => {
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const [shortUrl, setShortUrl] = useState<string>("");

  const createShortUrl = async (originalUrl: string) => {
    try {
      setLoading(true);

      setError(null);

      const response = await client.post(
        "/shorturl",

        {
          originalUrl: originalUrl,
        },
      );

      setShortUrl(response.data.shortUrl);

      return response.data;
    } catch (error: any) {
      setError(error.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return {
    createShortUrl,

    shortUrl,

    loading,

    error,
  };
};
