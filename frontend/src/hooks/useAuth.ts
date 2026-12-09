import { useState } from "react";
import client from "../api/client";
import { getApiErrorCode, getApiErrorMessage } from "../api/errors";
import { ERROR_CODES } from "../constants/errorCodes";
import { ERROR_MESSAGES } from "../constants/messages";

type AuthResponse = {
  token: string;
  user: { id: number; name: string; email: string };
};

export const useAuth = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [errorCode, setErrorCode] = useState<string>();

  const signup = async (name: string, email: string, password: string) => {
    setLoading(true);
    setError("");
    setErrorCode(undefined);
    try {
      const response = await client.post<{ message: string }>("/auth/signup", {
        name,
        email,
        password,
      });
      return response.data;
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, ERROR_MESSAGES.auth.signupFailed));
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
      setError(getApiErrorMessage(requestError, ERROR_MESSAGES.auth.resendVerificationFailed));
      return undefined;
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    setLoading(true);
    setError("");
    setErrorCode(undefined);
    try {
      const response = await client.post<AuthResponse>("/auth/login", { email, password });
      localStorage.setItem("token", response.data.token);
      return response.data;
    } catch (requestError) {
      const requestErrorCode = getApiErrorCode(requestError);
      setError(
        requestErrorCode === ERROR_CODES.emailNotVerified
          ? ERROR_MESSAGES.auth.emailNotVerified
          : getApiErrorMessage(requestError, ERROR_MESSAGES.auth.loginFailed),
      );
      setErrorCode(requestErrorCode);
      return undefined;
    } finally {
      setLoading(false);
    }
  };

  return { signup, resendVerification, login, loading, error, errorCode };
};
