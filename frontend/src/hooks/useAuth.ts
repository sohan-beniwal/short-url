import { useState } from "react";
import axios from "axios";
import client from "../api/client";

type AuthResponse = {
  token: string;
  user: { id: number; name: string; email: string };
};

const getErrorMessage = (error: unknown, fallback: string) =>
  axios.isAxiosError<{ message?: string }>(error)
    ? error.response?.data?.message || fallback
    : fallback;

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

  return { signup, login, loading, error };
};
