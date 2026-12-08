import { useState } from "react";
import axios from "axios";
import client from "../api/client";

type AuthResponse = {
  token: string;
  user: { id: number; name: string; email: string };
};

const getErrorMessage = (error: unknown, fallback: string) => {
  if (!axios.isAxiosError<{ message?: string }>(error)) return fallback;

  return error.response?.data?.message || fallback;
};

export const useAuth = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const signup = async (name: string, email: string, password: string) => {
    setLoading(true);
    setError("");
    try {
      const response = await client.post<{ message: string }>("/auth/signup", {
        name,
        email,
        password,
      });
      return response.data;
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Signup failed. Please try again."));
      return undefined;
    } finally {
      setLoading(false);
    }
  };

  const resendVerification = async (email: string, password: string) => {
    setLoading(true);
    setError("");
    try {
      const response = await client.post<{ message: string }>(
        "/auth/resend-verification",
        { email, password },
      );
      return response.data;
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Unable to resend verification email."));
      return undefined;
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    setLoading(true);
    setError("");
    try {
      const response = await client.post<AuthResponse>("/auth/login", { email, password });
      localStorage.setItem("token", response.data.token);
      return response.data;
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Login failed. Please try again."));
      return undefined;
    } finally {
      setLoading(false);
    }
  };

  return { signup, resendVerification, login, loading, error };
};
