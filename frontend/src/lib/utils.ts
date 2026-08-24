import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { API_IMAGE_URL } from './api';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Resolve a user-uploaded image (server filename or absolute URL) to a URL. */
export function getProfileImage(image?: string | null): string {
  if (!image) return '';
  if (image.startsWith('http') || image.startsWith('data:')) return image;
  return `${API_IMAGE_URL}/${image}`;
}

export function initials(name?: string | null): string {
  if (!name) return '?';
  return name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function formatDate(date: string | Date, withTime = false): string {
  const d = new Date(date);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}

export function timeAgo(date: string | Date): string {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(date);
}

/** A session can be joined from this long before its start time. */
export const JOIN_WINDOW_MS = 10 * 60 * 1000;

/** `hh:mm` in the viewer's own timezone. */
export function formatClock(date: string | Date): string {
  const d = new Date(date);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

export function formatTimeRange(start: string | Date, end: string | Date): string {
  return `${formatClock(start)} – ${formatClock(end)}`;
}

/**
 * Human countdown to a moment: `in 3d`, `in 2h 15m`, `in 8m`, `live now`,
 * `ended`. `endsAt` distinguishes an in-progress session from a finished one.
 */
export function countdownTo(start: string | Date, endsAt?: string | Date | null): string {
  const startMs = new Date(start).getTime();
  if (isNaN(startMs)) return '—';
  const endMs = endsAt ? new Date(endsAt).getTime() : startMs;
  const now = Date.now();

  if (now >= startMs) return now <= endMs ? 'live now' : 'ended';

  const diff = startMs - now;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'starting now';
  if (minutes < 60) return `in ${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    const rest = minutes % 60;
    return rest ? `in ${hours}h ${rest}m` : `in ${hours}h`;
  }
  const days = Math.floor(hours / 24);
  return `in ${days}d`;
}

/** True while a session is joinable — from 10 min before start until it ends. */
export function isJoinable(start: string | Date, end?: string | Date | null): boolean {
  const startMs = new Date(start).getTime();
  if (isNaN(startMs)) return false;
  const endMs = end ? new Date(end).getTime() : startMs + 60 * 60 * 1000;
  const now = Date.now();
  return now >= startMs - JOIN_WINDOW_MS && now <= endMs;
}

/** `Post.fees` is stored as a string — pull a comparable number out of it. */
export function parseFee(fees?: string | number | null): number {
  if (typeof fees === 'number') return fees;
  if (!fees) return 0;
  return Number(String(fees).replace(/[^\d.]/g, '')) || 0;
}

/**
 * Skills are `#`-delimited in the database but `/profile/:id` already splits
 * them into an array, so accept either shape.
 */
export function parseSkills(skills?: string | string[] | null): string[] {
  if (!skills) return [];
  const list = Array.isArray(skills) ? skills : skills.split('#');
  return list.map((skill) => String(skill).trim()).filter(Boolean);
}

/** `Good morning` / `Good afternoon` / `Good evening` for the viewer's clock. */
export function greeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

/** `hh:mm` suitable for an `<input type="time">` — local, not UTC. */
export function toTimeInputValue(date: string | Date): string {
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** `yyyy-mm-dd` suitable for an `<input type="date">` — local, not UTC. */
export function toDateInputValue(date: string | Date): string {
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
}

/**
 * Where to send someone once they are signed in. The edge guard appends
 * `?next=` when it bounces a visitor off a protected route, so a landing-page
 * link like `/home?subject=Physics` survives the detour through sign-in.
 *
 * Read from `window.location` rather than `useSearchParams` so the auth pages
 * don't need a Suspense boundary, and only accept site-relative paths so the
 * parameter can't be turned into an open redirect.
 */
export function postLoginPath(role?: string | null): string {
  if (role === 'ADMIN') return '/dashboard';
  if (typeof window === 'undefined') return '/overview';
  const next = new URLSearchParams(window.location.search).get('next');
  if (next && next.startsWith('/') && !next.startsWith('//')) return next;
  return '/overview';
}

export const MEDIUMS = ['Bangla Version', 'English Version', 'English Medium', 'Madrasah'];
export const CLASSES = [
  'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
  'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10',
  'Class 11', 'Class 12', 'Admission Test', 'University Level',
];
export const SUBJECTS = [
  'Bangla', 'English', 'Mathematics', 'Higher Mathematics', 'Physics',
  'Chemistry', 'Biology', 'Science', 'ICT', 'Religion', 'Social Science',
  'Accounting', 'Finance', 'Economics', 'Business Studies', 'Arabic',
];
