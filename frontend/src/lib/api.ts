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

/**
 * Pages that must never trigger the session-expiry bounce: the marketing site
 * and every auth screen. Redirecting away from these is what turns one 401 into
 * a reload loop, since the destination is itself behind the edge guard.
 */
const NO_BOUNCE = [
  '/student/',
  '/teacher/',
  '/admin/',
  '/verify-email',
  '/verifiedEmail',
  '/forgot-password',
  '/change-email',
  '/change-password',
  '/account-blocked',
  '/unauthorized',
];

function shouldBounce(pathname: string): boolean {
  if (pathname === '/') return false;
  return !NO_BOUNCE.some((prefix) => pathname.startsWith(prefix));
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Full-page redirect on hard session expiry; individual callers handle
    // softer 401s where it makes sense (e.g. public pages).
    if (
      error.response?.status === 401 &&
      typeof window !== 'undefined' &&
      shouldBounce(window.location.pathname)
    ) {
      const next = `${window.location.pathname}${window.location.search}`;
      window.location.href = `/student/signin?next=${encodeURIComponent(next)}`;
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
