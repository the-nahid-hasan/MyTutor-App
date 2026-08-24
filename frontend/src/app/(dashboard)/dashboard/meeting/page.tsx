'use client';

import { useEffect, useState } from 'react';
import { ExternalLink, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { AdminShell } from '@/components/admin/admin-shell';
import { Card, CardContent } from '@/components/ui/card';
import { Badge, EmptyState, Skeleton } from '@/components/ui/data-display';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/overlays';
import { Button } from '@/components/ui/button';
import { api, getErrorMessage } from '@/lib/api';
import type { Meeting, Post, User } from '@/lib/types';
import { formatDate } from '@/lib/utils';

interface AdminMeeting extends Omit<Meeting, 'User' | 'Teacher' | 'Post'> {
  User: Pick<User, 'id' | 'name' | 'email'>;
  Teacher: Pick<User, 'id' | 'name' | 'email'>;
  Post: Pick<Post, 'id' | 'subject' | 'Class'> | null;
}

export default function AdminMeetingsPage() {
  const [meetings, setMeetings] = useState<AdminMeeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<AdminMeeting | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get('/dashboard/meetings');
      setMeetings(data);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load meetings'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function remove() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await api.delete(`/dashboard/meetings/${deleteTarget.id}`);
      toast.success('Meeting deleted');
      setDeleteTarget(null);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Delete failed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell title="Meetings" description="All scheduled sessions">
      <Card>
        <CardContent className="p-6">
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-14" />
              ))}
            </div>
          ) : meetings.length === 0 ? (
            <EmptyState title="No meetings" description="Sessions will appear here once scheduled." />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Tutor</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Starts</TableHead>
                  <TableHead>Ends</TableHead>
                  <TableHead className="w-24" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {meetings.map((meeting) => {
                  const upcoming = new Date(meeting.end).getTime() > Date.now();
                  return (
                    <TableRow key={meeting.id}>
                      <TableCell>
                        <p className="font-semibold">{meeting.title}</p>
                        <Badge variant={upcoming ? 'accent' : 'secondary'} className="mt-1">
                          {upcoming ? 'Upcoming' : 'Completed'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm">{meeting.User?.name}</TableCell>
                      <TableCell className="text-sm">{meeting.Teacher?.name}</TableCell>
                      <TableCell>
                        {meeting.Post ? (
                          <Badge variant="secondary">
                            {meeting.Post.subject} · {meeting.Post.Class}
                          </Badge>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(meeting.start, true)}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(meeting.end, true)}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button size="sm" variant="outline" asChild>
                            <a href={meeting.link} target="_blank" rel="noreferrer">
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label="Delete meeting"
                            className="text-destructive"
                            onClick={() => setDeleteTarget(meeting)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete this meeting?</DialogTitle>
            <DialogDescription>
              Participants will no longer be able to join this session.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={remove} loading={busy}>
              Delete meeting
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
