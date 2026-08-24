'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import {
  CalendarDays,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Clock,
  Link2,
  Star,
  Trash2,
  Video,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input, Label, Textarea } from '@/components/ui/form-controls';
import { Card, CardContent } from '@/components/ui/card';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Badge,
  EmptyState,
  Skeleton,
} from '@/components/ui/data-display';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/overlays';
import { PageHeader } from '@/components/layout/page-header';
import { AddToCalendar } from '@/components/meeting/add-to-calendar';
import { NextSessionCard, counterpart } from '@/components/meeting/next-session-card';
import { api, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/auth-provider';
import { useNow } from '@/hooks/use-now';
import { meetingTitle } from '@/lib/calendar';
import type { Meeting } from '@/lib/types';
import {
  cn,
  countdownTo,
  formatDate,
  formatTimeRange,
  getProfileImage,
  isJoinable,
  toDateInputValue,
  toTimeInputValue,
} from '@/lib/utils';

export default function MeetingPage() {
  const { user } = useAuth();
  const now = useNow(30_000);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);

  const [reschedule, setReschedule] = useState<Meeting | null>(null);
  const [resForm, setResForm] = useState({ date: '', start: '', end: '', link: '' });
  const [cancelTarget, setCancelTarget] = useState<Meeting | null>(null);
  const [ratingTarget, setRatingTarget] = useState<Meeting | null>(null);
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    if (!user) return;
    try {
      const { data } = await api.get(`/meeting/get/${user.id}/${user.role}`);
      setMeetings(Array.isArray(data) ? data : []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load meetings'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const { upcoming, past } = useMemo(() => {
    const reference = now || Date.now();
    return {
      upcoming: meetings
        .filter((m) => new Date(m.end ?? m.start).getTime() >= reference)
        .sort((a, b) => +new Date(a.start) - +new Date(b.start)),
      past: meetings
        .filter((m) => new Date(m.end ?? m.start).getTime() < reference)
        .sort((a, b) => +new Date(b.start) - +new Date(a.start)),
    };
  }, [meetings, now]);

  function openReschedule(meeting: Meeting) {
    // Prefill in the viewer's own timezone — `saveReschedule` parses the inputs
    // as local time, so a UTC prefill would silently shift the meeting.
    setResForm({
      date: toDateInputValue(meeting.start),
      start: toTimeInputValue(meeting.start),
      end: toTimeInputValue(meeting.end),
      link: meeting.link,
    });
    setReschedule(meeting);
  }

  async function saveReschedule() {
    if (!reschedule) return;
    if (!resForm.date || !resForm.start || !resForm.end) {
      toast.error('Fill in date and times');
      return;
    }
    if (resForm.end <= resForm.start) {
      toast.error('The end time must be after the start time');
      return;
    }
    setBusy(true);
    try {
      const startIso = new Date(`${resForm.date}T${resForm.start}`).toISOString();
      const endIso = new Date(`${resForm.date}T${resForm.end}`).toISOString();
      await api.put(`/meeting/${reschedule.id}`, {
        title: reschedule.title,
        start: startIso,
        end: endIso,
        link: resForm.link,
        date: resForm.date,
      });
      toast.success('Meeting rescheduled');
      setReschedule(null);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not reschedule'));
    } finally {
      setBusy(false);
    }
  }

  async function cancelMeeting() {
    if (!cancelTarget) return;
    setBusy(true);
    try {
      await api.delete(`/meeting/${cancelTarget.postId}`);
      toast.success('Meeting cancelled');
      setCancelTarget(null);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not cancel meeting'));
    } finally {
      setBusy(false);
    }
  }

  async function submitRating() {
    if (!ratingTarget || !user) return;
    if (rating < 1) {
      toast.error('Pick a star rating');
      return;
    }
    setBusy(true);
    try {
      await api.post('/rating/review', {
        rating,
        review,
        postId: ratingTarget.postId,
        ratingBy: user.id,
        ratingTo: user.role === 'STUDENT' ? ratingTarget.teacherId : ratingTarget.userId,
        meetingId: ratingTarget.id,
      });
      toast.success('Thanks for the review!');
      setRatingTarget(null);
      setRating(0);
      setReview('');
      load();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not submit review'));
    } finally {
      setBusy(false);
    }
  }

  function MeetingCard({ meeting, isPast }: { meeting: Meeting; isPast: boolean }) {
    const alreadyRated = meeting.Rating?.some((r) => r.ratingBy === user?.id);
    const other = counterpart(meeting, user?.role);
    const joinable = now > 0 && isJoinable(meeting.start, meeting.end);

    return (
      <Card>
        <CardContent className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold">{meetingTitle(meeting)}</h3>
                <Badge variant={isPast ? 'secondary' : joinable ? 'success' : 'accent'}>
                  {isPast ? 'Completed' : now > 0 ? countdownTo(meeting.start, meeting.end) : 'Upcoming'}
                </Badge>
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5" />
                  {formatDate(meeting.start)}
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  {formatTimeRange(meeting.start, meeting.end)}
                </span>
                {meeting.Post?.medium && <span>{meeting.Post.medium}</span>}
              </div>
              {other && (
                <Link
                  href={`/profile/${other.id}`}
                  className="mt-3 inline-flex items-center gap-2 text-xs transition-colors hover:text-primary"
                >
                  <Avatar className="h-6 w-6">
                    <AvatarImage src={getProfileImage(other.profileImage)} alt="" />
                    <AvatarFallback name={other.name} className="text-[9px]" />
                  </Avatar>
                  <span className="font-medium">{other.name}</span>
                  <span className="text-muted-foreground">
                    · {user?.role === 'TEACHER' ? 'Student' : 'Tutor'}
                  </span>
                </Link>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {!isPast && (
                <>
                  <Button
                    size="sm"
                    asChild={joinable}
                    disabled={!joinable}
                    title={joinable ? undefined : 'Opens 10 minutes before the session'}
                  >
                    {joinable ? (
                      <Link href={`/meeting-room/${meeting.id}`}>
                        <Video className="h-3.5 w-3.5" /> Join
                      </Link>
                    ) : (
                      <>
                        <Video className="h-3.5 w-3.5" /> Join
                      </>
                    )}
                  </Button>
                  <AddToCalendar meeting={meeting} label="Calendar" />
                  <Button size="sm" variant="outline" onClick={() => openReschedule(meeting)}>
                    <CalendarPlus className="h-3.5 w-3.5" /> Reschedule
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label="Cancel meeting"
                    onClick={() => setCancelTarget(meeting)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </>
              )}
              {isPast && !alreadyRated && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setRatingTarget(meeting);
                    setRating(0);
                    setReview('');
                  }}
                >
                  <Star className="h-3.5 w-3.5" /> Rate session
                </Button>
              )}
              {isPast && alreadyRated && <Badge variant="success">Reviewed</Badge>}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  /* -------------------------------- calendar -------------------------------- */
  const monthGrid = useMemo(() => {
    const start = startOfWeek(startOfMonth(month), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(month), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [month]);

  const dayMeetings = useMemo(() => {
    if (!selectedDay) return [];
    return meetings
      .filter((m) => isSameDay(new Date(m.start), selectedDay))
      .sort((a, b) => +new Date(a.start) - +new Date(b.start));
  }, [meetings, selectedDay]);

  if (loading) {
    return (
      <div className="container max-w-4xl space-y-4 py-8">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
    );
  }

  return (
    <div className="container max-w-4xl py-8 md:py-10">
      <PageHeader
        eyebrow="Schedule"
        title="Your sessions"
        description="Join upcoming sessions, add them to your calendar, reschedule, and review completed ones."
      />

      {upcoming[0] && (
        <div className="mb-6">
          <NextSessionCard meeting={upcoming[0]} role={user?.role} />
        </div>
      )}

      <Tabs defaultValue="list">
        <TabsList>
          <TabsTrigger value="list">List</TabsTrigger>
          <TabsTrigger value="calendar">
            <CalendarDays className="h-3.5 w-3.5" /> Calendar
          </TabsTrigger>
        </TabsList>

        {/* ---------------------------------- list --------------------------------- */}
        <TabsContent value="list" className="space-y-8">
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Upcoming <Badge variant="accent">{upcoming.length}</Badge>
            </h2>
            {upcoming.length === 0 ? (
              <EmptyState
                icon={<Video />}
                title="No upcoming sessions"
                description="After a successful tuition payment you can schedule your first session."
                action={
                  <Button variant="outline" asChild>
                    <Link href="/home">Browse tuitions</Link>
                  </Button>
                }
              />
            ) : (
              upcoming.map((m) => <MeetingCard key={m.id} meeting={m} isPast={false} />)
            )}
          </section>

          {past.length > 0 && (
            <section className="space-y-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                Past <Badge variant="secondary">{past.length}</Badge>
              </h2>
              {past.map((m) => (
                <MeetingCard key={m.id} meeting={m} isPast />
              ))}
            </section>
          )}
        </TabsContent>

        {/* -------------------------------- calendar ------------------------------- */}
        <TabsContent value="calendar">
          <Card>
            <div className="flex items-center justify-between gap-3 border-b p-4">
              <h2 className="font-display text-base font-semibold">
                {format(month, 'MMMM yyyy')}
              </h2>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Previous month"
                  onClick={() => setMonth((m) => addMonths(m, -1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setMonth(startOfMonth(new Date()));
                    setSelectedDay(new Date());
                  }}
                >
                  Today
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Next month"
                  onClick={() => setMonth((m) => addMonths(m, 1))}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <CardContent className="p-4">
              <div className="grid grid-cols-7 gap-1 text-center">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
                  <div key={day} className="label-micro pb-2">
                    {day.slice(0, 1)}
                    <span className="hidden sm:inline">{day.slice(1)}</span>
                  </div>
                ))}
                {monthGrid.map((day) => {
                  const count = meetings.filter((m) =>
                    isSameDay(new Date(m.start), day),
                  ).length;
                  const outside = !isSameMonth(day, month);
                  const selected = selectedDay && isSameDay(day, selectedDay);
                  return (
                    <button
                      key={day.toISOString()}
                      type="button"
                      onClick={() => setSelectedDay(day)}
                      aria-label={`${format(day, 'd MMMM yyyy')}${count ? `, ${count} session(s)` : ''}`}
                      aria-pressed={!!selected}
                      className={cn(
                        'relative flex aspect-square flex-col items-center justify-center rounded-md text-sm transition-colors',
                        outside && 'text-muted-foreground/40',
                        !outside && 'hover:bg-secondary',
                        isToday(day) && !selected && 'font-bold text-primary',
                        selected && 'bg-primary text-primary-foreground hover:bg-primary',
                      )}
                    >
                      {format(day, 'd')}
                      {count > 0 && (
                        <span
                          className={cn(
                            'absolute bottom-1 h-1.5 w-1.5 rounded-full',
                            selected ? 'bg-primary-foreground' : 'bg-primary',
                          )}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <div className="mt-4 space-y-3">
            {!selectedDay ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                Pick a day to see its sessions. Dots mark days with a session.
              </p>
            ) : dayMeetings.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No sessions on {format(selectedDay, 'd MMMM yyyy')}.
              </p>
            ) : (
              <>
                <h3 className="text-sm font-semibold">
                  {format(selectedDay, 'EEEE d MMMM')} · {dayMeetings.length} session
                  {dayMeetings.length === 1 ? '' : 's'}
                </h3>
                {dayMeetings.map((m) => (
                  <MeetingCard
                    key={m.id}
                    meeting={m}
                    isPast={new Date(m.end ?? m.start).getTime() < (now || Date.now())}
                  />
                ))}
              </>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Reschedule dialog */}
      <Dialog open={!!reschedule} onOpenChange={(v) => !v && setReschedule(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reschedule session</DialogTitle>
            <DialogDescription>
              Times are read in your own timezone
              {typeof Intl !== 'undefined' &&
                ` (${Intl.DateTimeFormat().resolvedOptions().timeZone})`}
              .
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-2">
              <Label>Date</Label>
              <Input
                type="date"
                value={resForm.date}
                onChange={(e) => setResForm((f) => ({ ...f, date: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Starts</Label>
              <Input
                type="time"
                value={resForm.start}
                onChange={(e) => setResForm((f) => ({ ...f, start: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Ends</Label>
              <Input
                type="time"
                value={resForm.end}
                onChange={(e) => setResForm((f) => ({ ...f, end: e.target.value }))}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label className="flex items-center gap-1.5">
              <Link2 className="h-3.5 w-3.5" /> Meeting link
            </Label>
            <Input
              value={resForm.link}
              onChange={(e) => setResForm((f) => ({ ...f, link: e.target.value }))}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReschedule(null)}>
              Cancel
            </Button>
            <Button onClick={saveReschedule} loading={busy}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel dialog */}
      <Dialog open={!!cancelTarget} onOpenChange={(v) => !v && setCancelTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Cancel this session?</DialogTitle>
            <DialogDescription>
              The meeting is removed and the related payment is marked cancelled.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelTarget(null)}>
              Keep session
            </Button>
            <Button variant="destructive" onClick={cancelMeeting} loading={busy}>
              Cancel session
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rating dialog */}
      <Dialog open={!!ratingTarget} onOpenChange={(v) => !v && setRatingTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>How was the session?</DialogTitle>
            <DialogDescription>Your feedback helps other students.</DialogDescription>
          </DialogHeader>
          <div className="flex justify-center gap-1.5 py-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                aria-label={`${star} star`}
                onClick={() => setRating(star)}
                className="transition-transform hover:scale-110"
              >
                <Star
                  className={cn(
                    'h-8 w-8',
                    star <= rating ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground',
                  )}
                />
              </button>
            ))}
          </div>
          <div className="space-y-2">
            <Label htmlFor="review">Review (optional)</Label>
            <Textarea
              id="review"
              placeholder="Great at explaining difficult concepts…"
              value={review}
              onChange={(e) => setReview(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRatingTarget(null)}>
              Skip
            </Button>
            <Button onClick={submitRating} loading={busy}>
              Submit review
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
