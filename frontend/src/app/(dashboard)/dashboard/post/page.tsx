'use client';

import { useEffect, useMemo, useState } from 'react';
import { Bookmark, BookmarkCheck, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { AdminShell } from '@/components/admin/admin-shell';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/form-controls';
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
import type { Post } from '@/lib/types';
import { formatDate } from '@/lib/utils';

interface AdminPost extends Omit<Post, 'TutorRequest'> {
  TutorRequest: { id: string }[];
}

export default function AdminPostsPage() {
  const [posts, setPosts] = useState<AdminPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<AdminPost | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get('/dashboard/posts');
      setPosts(data);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load posts'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter((p) =>
      `${p.subject} ${p.Class} ${p.User?.name ?? ''}`.toLowerCase().includes(q),
    );
  }, [posts, search]);

  async function toggleBooked(post: AdminPost) {
    try {
      await api.put(`/dashboard/posts/${post.id}`, { booked: !post.booked });
      toast.success(post.booked ? 'Marked as available' : 'Marked as booked');
      load();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Update failed'));
    }
  }

  async function remove() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await api.delete(`/dashboard/posts/${deleteTarget.id}`);
      toast.success('Post deleted');
      setDeleteTarget(null);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Delete failed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell title="Posts" description="Moderate tuition requests">
      <Card>
        <CardContent className="p-6">
          <div className="relative mb-5 max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search subject, class or author…"
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-14" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState title="No posts found" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Post</TableHead>
                  <TableHead>Class / Medium</TableHead>
                  <TableHead>Fee</TableHead>
                  <TableHead>Requests</TableHead>
                  <TableHead>Posted by</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="w-24" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((post) => (
                  <TableRow key={post.id}>
                    <TableCell>
                      <p className="font-semibold">{post.subject}</p>
                      <p className="line-clamp-1 max-w-xs text-xs text-muted-foreground">
                        {post.description}
                      </p>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <Badge variant="secondary">{post.Class}</Badge>
                        <span className="text-xs text-muted-foreground">{post.medium}</span>
                      </div>
                    </TableCell>
                    <TableCell className="font-semibold">৳{post.fees}</TableCell>
                    <TableCell>
                      <Badge variant="accent">{post.TutorRequest?.length ?? 0}</Badge>
                    </TableCell>
                    <TableCell className="text-sm">{post.User?.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(post.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant={post.booked ? 'secondary' : 'outline'}
                          aria-label="Toggle booked"
                          onClick={() => toggleBooked(post)}
                        >
                          {post.booked ? (
                            <BookmarkCheck className="h-4 w-4" />
                          ) : (
                            <Bookmark className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label="Delete post"
                          className="text-destructive"
                          onClick={() => setDeleteTarget(post)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete this post?</DialogTitle>
            <DialogDescription>
              This permanently removes the tuition request, its applications,
              meetings and payments.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={remove} loading={busy}>
              Delete post
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
