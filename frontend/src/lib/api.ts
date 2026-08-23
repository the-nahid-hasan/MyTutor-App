import axios from 'axios';

export const API_URL =
  process.env.NEXT_PUBLIC_PRODUCTION === 'PRODUCTION'
    ? process.env.NEXT_PUBLIC_API_URL
    : process.env.NEXT_PUBLIC_API_URL_DEV || 'http://localhost:3001/api';

export const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001';

export const API_IMAGE_URL =
  process.env.NEXT_PUBLIC_API_URL_IMAGE || 'http://localhost:3001/uploads';

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Full-page redirect on hard session expiry; individual callers handle
    // softer 401s where it makes sense (e.g. public pages).
    if (
      error.response?.status === 401 &&
      typeof window !== 'undefined' &&
      !window.location.pathname.startsWith('/admin') &&
      !['/', '/home'].includes(window.location.pathname)
    ) {
      window.location.href = '/home';
    }
    return Promise.reject(error);
  },
);

/** Extract a human-friendly message from any axios error. */
export function getErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as any;
    return (
      data?.message ||
      (Array.isArray(data?.details) ? data.details.join(', ') : undefined) ||
      error.message ||
      fallback
    );
  }
  if (error instanceof Error) return error.message;
  return fallback;
}
