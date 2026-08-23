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
