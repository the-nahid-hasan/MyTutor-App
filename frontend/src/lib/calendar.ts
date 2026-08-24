import type { Meeting } from './types';

/**
 * Calendar hand-off helpers — turn a meeting into something the user's real
 * calendar understands. No dependency needed: iCalendar is plain text and
 * Google takes a query string.
 */

/** iCalendar wants `YYYYMMDDTHHMMSSZ` in UTC. */
function toIcsStamp(date: string | Date): string {
  return new Date(date).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

/** Escape per RFC 5545: backslash, semicolon, comma, and newlines. */
function escapeText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

export function meetingTitle(meeting: Meeting): string {
  const subject = meeting.Post?.subject;
  const cls = meeting.Post?.Class;
  if (subject && cls) return `${subject} — ${cls}`;
  return subject || meeting.title || 'MyTutor session';
}

function meetingDetails(meeting: Meeting, joinUrl: string): string {
  const parts = [`Join: ${joinUrl}`];
  if (meeting.Post?.subject) parts.push(`Subject: ${meeting.Post.subject}`);
  if (meeting.Teacher?.name) parts.push(`Tutor: ${meeting.Teacher.name}`);
  if (meeting.User?.name) parts.push(`Student: ${meeting.User.name}`);
  return parts.join('\n');
}

/** Absolute URL to the in-app meeting room, safe to put in an invite. */
export function joinUrl(meeting: Meeting): string {
  const origin = typeof window === 'undefined' ? '' : window.location.origin;
  return `${origin}/meeting-room/${meeting.id}`;
}

/**
 * RFC 5545 caps a content line at 75 octets and folds the rest onto
 * continuation lines that start with a single space. Long DESCRIPTION values
 * (join link + subject + both names) run well past that, and strict parsers
 * reject the unfolded form. Counted in UTF-8 bytes, not characters, so an em
 * dash costs three.
 */
function foldLine(line: string): string {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) return line;

  const out: string[] = [];
  let current = '';
  let bytes = 0;
  // A continuation line carries one leading space, so it holds 74 octets.
  let limit = 75;

  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > limit) {
      out.push(current);
      current = '';
      bytes = 0;
      limit = 74;
    }
    current += char;
    bytes += size;
  }
  out.push(current);
  return out.join('\r\n ');
}

export function buildIcs(meeting: Meeting): string {
  const url = joinUrl(meeting);
  // CRLF line endings are required by RFC 5545; some clients reject LF-only.
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MyTutor//Session//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${meeting.id}@mytutor`,
    `DTSTAMP:${toIcsStamp(new Date())}`,
    `DTSTART:${toIcsStamp(meeting.start)}`,
    `DTEND:${toIcsStamp(meeting.end)}`,
    `SUMMARY:${escapeText(`MyTutor — ${meetingTitle(meeting)}`)}`,
    `DESCRIPTION:${escapeText(meetingDetails(meeting, url))}`,
    `URL:${escapeText(url)}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT30M',
    'ACTION:DISPLAY',
    'DESCRIPTION:MyTutor session starts in 30 minutes',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
    .map(foldLine)
    .join('\r\n');
}

export function googleCalendarUrl(meeting: Meeting): string {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `MyTutor — ${meetingTitle(meeting)}`,
    dates: `${toIcsStamp(meeting.start)}/${toIcsStamp(meeting.end)}`,
    details: meetingDetails(meeting, joinUrl(meeting)),
    location: joinUrl(meeting),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** Trigger a browser download of the meeting as an `.ics` file. */
export function downloadIcs(meeting: Meeting) {
  const blob = new Blob([buildIcs(meeting)], {
    type: 'text/calendar;charset=utf-8',
  });
  const href = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = href;
  link.download = `mytutor-${meetingTitle(meeting).toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(href);
}
