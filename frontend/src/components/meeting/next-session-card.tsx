'use client';

import Link from 'next/link';
import { CalendarDays, Clock, MessageSquare, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage, Badge } from '@/components/ui/data-display';
import { AddToCalendar } from '@/components/meeting/add-to-calendar';
import { useNow } from '@/hooks/use-now';
import { meetingTitle } from '@/lib/calendar';
import type { Meeting, Role } from '@/lib/types';
import {
  countdownTo,
  formatDate,
  formatTimeRange,
  getProfileImage,
  isJoinable,
} from '@/lib/utils';

/** Whoever is on the other side of the session, from the viewer's angle. */
export function counterpart(meeting: Meeting, role?: Role) {
  return role === 'TEACHER' ? meeting.User : meeting.Teacher;
}

/**
 * The hero card at the top of the overview: what's next, when, with whom, and
 * every action you'd want in the ten minutes before it starts.
 */
export function NextSessionCard({ meeting, role }: { meeting: Meeting; role?: Role }) {
  const now = useNow(15_000);
  const other = counterpart(meeting, role);
  // `now` is 0 until the first client tick — read it so the gate re-evaluates.
  const joinable = now > 0 && isJoinable(meeting.start, meeting.end);
  const countdown = now > 0 ? countdownTo(meeting.start, meeting.end) : '';

  return (
    <div className="relative overflow-hidden rounded-lg border bg-card p-5 shadow-soft md:p-6">
      <div className="pointer-events-none absolute inset-y-0 right-0 w-1/2 bg-gradient-to-l from-accent/60 to-transparent" />
      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="label-micro">Next session</p>
          <h2 className="mt-1.5 truncate font-display text-xl font-bold tracking-tight">
            {meetingTitle(meeting)}
          </h2>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" />
              {formatDate(meeting.start)}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              {formatTimeRange(meeting.start, meeting.end)}
            </span>
            {countdown && (
              <Badge variant={joinable ? 'success' : 'accent'}>{countdown}</Badge>
            )}
          </div>

          {other && (
            <Link
              href={`/profile/${other.id}`}
              className="mt-4 inline-flex items-center gap-2.5 rounded-md py-1 pr-2 text-sm transition-colors hover:text-primary"
            >
              <Avatar className="h-8 w-8">
                <AvatarImage src={getProfileImage(other.profileImage)} alt="" />
                <AvatarFallback name={other.name} />
              </Avatar>
              <span className="min-w-0">
                <span className="block truncate font-medium">{other.name}</span>
                <span className="block text-xs text-muted-foreground">
                  {role === 'TEACHER' ? 'Student' : 'Tutor'}
                </span>
              </span>
            </Link>
          )}
        </div>

        <div className="relative flex flex-wrap items-center gap-2">
          <Button asChild={joinable} disabled={!joinable} title={joinable ? undefined : 'Opens 10 minutes before the session'}>
            {joinable ? (
              <Link href={`/meeting-room/${meeting.id}`}>
                <Video className="h-4 w-4" /> Join now
              </Link>
            ) : (
              <>
                <Video className="h-4 w-4" /> Join
              </>
            )}
          </Button>
          <AddToCalendar meeting={meeting} size="default" />
          {other && (
            <Button variant="ghost" size="icon" asChild title={`Message ${other.name}`}>
              <Link href="/chats" aria-label={`Message ${other.name}`}>
                <MessageSquare className="h-4 w-4" />
              </Link>
            </Button>
          )}
        </div>
      </div>
      {!joinable && (
        <p className="relative mt-4 text-xs text-muted-foreground">
          The join link unlocks 10 minutes before the start time.
        </p>
      )}
    </div>
  );
}
