'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CalendarDays,
  CalendarPlus,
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
import { Badge, EmptyState, Skeleton } from '@/components/ui/data-display';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/overlays';
import { api, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/auth-provider';
import type { Meeting } from '@/lib/types';
import { formatDate } from '@/lib/utils';

export default function MeetingPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);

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
    const now = Date.now();
    return {
      upcoming: meetings
        .filter((m) => new Date(m.end ?? m.start).getTime() >= now)
        .sort((a, b) => +new Date(a.start) - +new Date(b.start)),
      past: meetings
        .filter((m) => new Date(m.end ?? m.start).getTime() < now)
        .sort((a, b) => +new Date(b.start) - +new Date(a.start)),
    };
  }, [meetings]);

  function openReschedule(meeting: Meeting) {
    const start = new Date(meeting.start);
    const end = new Date(meeting.end);
    setResForm({
      date: start.toISOString().slice(0, 10),
      start: start.toISOString().slice(11, 16),
      end: end.toISOString().slice(11, 16),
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
        ratingTo:
          user.role === 'STUDENT' ? ratingTarget.teacherId : ratingTarget.userId,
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
    return (
      <Card>
        <CardContent className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold">{meeting.title}</h3>
                <Badge variant={isPast ? 'secondary' : 'accent'}>
                  {isPast ? 'Completed' : 'Upcoming'}
                </Badge>
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5" />
                  {formatDate(meeting.start, true)}
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  {new Date(meeting.start).toLocaleTimeString('en-GB', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}{' '}
                  –{' '}
                  {new Date(meeting.end).toLocaleTimeString('en-GB', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {!isPast && (
                <>
                  <Button size="sm" asChild>
                    <Link href={`/meeting-room/${meeting.id}`}>
                      <Video className="h-3.5 w-3.5" /> Join
                    </Link>
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => openReschedule(meeting)}>
                    <CalendarPlus className="h-3.5 w-3.5" /> Reschedule
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setCancelTarget(meeting)}>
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
              {isPast && alreadyRated && (
                <Badge variant="success">Reviewed</Badge>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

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
    <div className="container max-w-4xl space-y-8 py-8 md:py-10">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight md:text-3xl">
          Your meetings
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Join upcoming sessions, reschedule, and review completed ones.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Upcoming <Badge variant="accent">{upcoming.length}</Badge>
        </h2>
        {upcoming.length === 0 ? (
          <EmptyState
            icon={<Video />}
            title="No upcoming meetings"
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

      {/* Reschedule dialog */}
      <Dialog open={!!reschedule} onOpenChange={(v) => !v && setReschedule(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reschedule meeting</DialogTitle>
            <DialogDescription>Pick a new date and time slot.</DialogDescription>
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
            <DialogTitle>Cancel this meeting?</DialogTitle>
            <DialogDescription>
              The meeting is removed and the related payment is marked cancelled.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelTarget(null)}>
              Keep meeting
            </Button>
            <Button variant="destructive" onClick={cancelMeeting} loading={busy}>
              Cancel meeting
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
                  className={`h-8 w-8 ${
                    star <= rating ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground'
                  }`}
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
