'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CalendarPlus, Clock, Link2, Video } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/form-controls';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/data-display';
import { FullPageLoader } from '@/components/ui/loader';
import { api, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/auth-provider';

function CreateMeetingInner() {
  const params = useSearchParams();
  const postId = params.get('postId');
  const teacherId = params.get('teacherId');
  const urlUserId = params.get('userId');
  const { user } = useAuth();
  const router = useRouter();

  const roomId = useMemo(
    () => (typeof window !== 'undefined' ? crypto.randomUUID() : 'room'),
    [],
  );

  const [form, setForm] = useState({
    title: 'Tuition Session',
    date: '',
    start: '',
    end: '',
    link: '',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setForm((f) =>
        f.link ? f : { ...f, link: `${window.location.origin}/meeting-room/${roomId}` },
      );
    }
  }, [roomId]);

  async function submit() {
    if (!form.date || !form.start || !form.end || !form.link) {
      toast.error('Fill in all fields');
      return;
    }
    if (form.end <= form.start) {
      toast.error('End time must be after start time');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/meeting/create', {
        title: form.title,
        userId: urlUserId || user!.id,
        teacherId,
        postId,
        date: form.date,
        start: form.start,
        end: form.end,
        link: form.link,
      });
      toast.success('Session scheduled!');
      router.push('/meeting');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not schedule meeting'));
    } finally {
      setSubmitting(false);
    }
  }

  if (!postId || !teacherId) {
    return (
      <div className="container max-w-xl py-16">
        <EmptyState
          icon={<Video />}
          title="No paid tuition selected"
          description="Complete a tuition payment first — then you can schedule sessions with your tutor."
        />
      </div>
    );
  }

  return (
    <div className="container max-w-xl py-8 md:py-12">
      <div className="mb-8">
        <h1 className="font-display text-2xl font-bold tracking-tight md:text-3xl">
          Schedule your session
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Pick a time that works for both of you. Both parties get an email
          reminder 30 minutes before the start.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Session details</CardTitle>
          <CardDescription>Times are in your local timezone (GMT+6).</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="date" className="flex items-center gap-1.5">
              <CalendarPlus className="h-3.5 w-3.5" /> Date
            </Label>
            <Input
              id="date"
              type="date"
              value={form.date}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="start" className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" /> Starts
              </Label>
              <Input
                id="start"
                type="time"
                value={form.start}
                onChange={(e) => setForm((f) => ({ ...f, start: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end" className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" /> Ends
              </Label>
              <Input
                id="end"
                type="time"
                value={form.end}
                onChange={(e) => setForm((f) => ({ ...f, end: e.target.value }))}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="link" className="flex items-center gap-1.5">
              <Link2 className="h-3.5 w-3.5" /> Meeting room link
            </Label>
            <Input
              id="link"
              value={form.link}
              onChange={(e) => setForm((f) => ({ ...f, link: e.target.value }))}
            />
            <p className="text-xs text-muted-foreground">
              Pre-generated video room — share or regenerate as needed.
            </p>
          </div>

          <div className="flex justify-end gap-3 border-t pt-5">
            <Button variant="outline" onClick={() => router.back()}>
              Cancel
            </Button>
            <Button onClick={submit} loading={submitting}>
              Schedule session
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function CreateMeetingPage() {
  return (
    <Suspense fallback={<FullPageLoader />}>
      <CreateMeetingInner />
    </Suspense>
  );
}
