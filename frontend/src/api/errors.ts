import axios from "axios";

export const getApiErrorMessage = (error: unknown, fallback: string) =>
  axios.isAxiosError<{ message?: string }>(error)
    ? error.response?.data?.message || fallback
    : fallback;

export const getApiErrorCode = (error: unknown) =>
  axios.isAxiosError<{ code?: string }>(error) ? error.response?.data?.code : undefined;
