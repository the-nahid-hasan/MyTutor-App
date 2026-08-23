'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  Banknote,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  MapPin,
  MessageSquarePlus,
  Pencil,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input, Label, Textarea } from '@/components/ui/form-controls';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Avatar,
  AvatarFallback,
  Badge,
  EmptyState,
  Skeleton,
} from '@/components/ui/data-display';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/overlays';
import { FullPageLoader } from '@/components/ui/loader';
import { api, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/auth-provider';
import type { Post, TutorRequest } from '@/lib/types';
import { formatDate, getProfileImage } from '@/lib/utils';

function PostDetailInner() {
  const { slug } = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const paymentStatus = searchParams.get('status');
  const { user, isTeacher, isStudent } = useAuth();
  const router = useRouter();

  const [post, setPost] = useState<Post | null>(null);
  const [requests, setRequests] = useState<TutorRequest[]>([]);
  const [interested, setInterested] = useState(false);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [applyOpen, setApplyOpen] = useState(false);
  const [comment, setComment] = useState('');
  const [applying, setApplying] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    description: '',
    fees: '',
    preferableTime: '',
  });

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    Promise.all([
      api.get(`/posts/${slug}`, { params: user ? { userId: user.id } : {} }),
      api.get(`/posts/request/${slug}`),
    ])
      .then(([postRes, reqRes]) => {
        setPost(postRes.data.post ?? null);
        setInterested(Boolean(postRes.data.interested));
        setRequests(reqRes.data.allRequest ?? []);
      })
      .catch((error) => toast.error(getErrorMessage(error, 'Could not load post')))
      .finally(() => setLoading(false));
  }, [slug, user]);

  useEffect(() => {
    if (paymentStatus === 'failed') toast.error('Payment failed. Please try again.');
    if (paymentStatus === 'cancelled') toast.info('Payment cancelled.');
  }, [paymentStatus]);

  const isOwner = user && post && post.userId === user.id;

  async function apply() {
    setApplying(true);
    try {
      await api.post(`/posts/request/${slug}`, { comment });
      toast.success('Application sent!');
      setApplyOpen(false);
      setComment('');
      setInterested(true);
      const { data } = await api.get(`/posts/request/${slug}`);
      setRequests(data.allRequest ?? []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not apply'));
    } finally {
      setApplying(false);
    }
  }

  async function withdraw() {
    try {
      await api.delete(`/posts/request/${slug}`);
      toast.success('Application withdrawn');
      setInterested(false);
      setRequests((r) => r.filter((req) => req.userId !== user?.id));
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not withdraw'));
    }
  }

  async function pay() {
    if (!post) return;
    setPaying(true);
    try {
      const { data } = await api.post('/payment/create', {
        postId: post.id,
        amount: Number(post.fees),
        teacherId: post.userId,
        userId: user!.id,
      });
      if (data.GatewayPageURL) {
        window.location.href = data.GatewayPageURL;
      } else {
        toast.error('Payment gateway unavailable');
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not start payment'));
    } finally {
      setPaying(false);
    }
  }

  async function saveEdit() {
    if (!post) return;
    try {
      await api.put(`/posts/updatePost/${post.id}`, {
        medium: post.medium,
        selectedClass: post.Class,
        subject: post.subject,
        fees: editForm.fees,
        description: editForm.description,
        preferableTime: editForm.preferableTime,
        preferableDate: post.preferableDate ?? undefined,
      });
      setPost({
        ...post,
        description: editForm.description,
        fees: editForm.fees,
        preferableTime: editForm.preferableTime,
      });
      setEditOpen(false);
      toast.success('Post updated');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not update post'));
    }
  }

  async function remove() {
    if (!post) return;
    try {
      await api.delete(`/posts/${post.id}`);
      toast.success('Post deleted');
      router.push('/home');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not delete post'));
    }
  }

  if (loading) return <FullPageLoader />;
  if (!post) {
    return (
      <div className="container py-16">
        <EmptyState title="Post not found" description="This tuition may have been removed." />
      </div>
    );
  }

  return (
    <div className="container max-w-5xl py-8 md:py-10">
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        {/* Main column */}
        <div className="space-y-6">
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Badge variant="accent" className="text-[13px]">{post.subject}</Badge>
              <Badge variant="secondary">{post.Class}</Badge>
              {post.booked && <Badge variant="success">Booked</Badge>}
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight md:text-3xl">
              {post.subject} tutor needed for {post.Class}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Posted {formatDate(post.createdAt)} · {requests.length} tutor
              {requests.length === 1 ? '' : 's'} applied
            </p>
          </div>

          <Card>
            <CardContent className="p-6">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                Description
              </h2>
              <p className="whitespace-pre-line text-sm leading-relaxed">
                {post.description}
              </p>

              <div className="mt-6 grid gap-3 border-t pt-5 sm:grid-cols-2">
                {[
                  { icon: BookOpen, label: 'Medium', value: post.medium },
                  { icon: Banknote, label: 'Monthly fee', value: `৳${post.fees}` },
                  {
                    icon: Clock,
                    label: 'Preferred time',
                    value: post.preferableTime || 'Flexible',
                  },
                  {
                    icon: CalendarDays,
                    label: 'Start date',
                    value: post.preferableDate ? formatDate(post.preferableDate) : 'As soon as possible',
                  },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">{label}</p>
                      <p className="text-sm font-medium">{value}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Tutor applications */}
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle className="flex items-center gap-2 text-base">
                <Users className="h-4 w-4 text-primary" /> Tutor applications
              </CardTitle>
              <Badge variant="secondary">{requests.length}</Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              {requests.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  No tutors have applied yet.
                </p>
              ) : (
                requests.map((request) => (
                  <div
                    key={request.id}
                    className="flex items-start gap-3 rounded-lg border p-4"
                  >
                    <Link href={`/profile/${request.userId}`}>
                      <Avatar className="mt-0.5">
                        {request.User?.profileImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={getProfileImage(request.User.profileImage)}
                            alt={request.User.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <AvatarFallback name={request.User?.name} />
                        )}
                      </Avatar>
                    </Link>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/profile/${request.userId}`}
                          className="text-sm font-semibold hover:text-primary"
                        >
                          {request.User?.name}
                        </Link>
                        <Badge variant="accent" className="text-[10px]">Tutor</Badge>
                        {request.userId === user?.id && (
                          <Badge variant="secondary" className="text-[10px]">You</Badge>
                        )}
                      </div>
                      {request.comment && (
                        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                          {request.comment}
                        </p>
                      )}
                      <p className="mt-1.5 text-xs text-muted-foreground">
                        Applied {formatDate(request.createdAt)}
                      </p>
                    </div>
                    {isStudent && post.userId !== user?.id && (
                      <Button size="sm" variant="outline" asChild>
                        <Link href={`/chats`}>
                          <MessageSquarePlus className="h-3.5 w-3.5" /> Chat
                        </Link>
                      </Button>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <Link href={`/profile/${post.userId}`}>
                  <Avatar className="h-14 w-14 border">
                    {post.User?.profileImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={getProfileImage(post.User.profileImage)}
                        alt={post.User.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <AvatarFallback name={post.User?.name} />
                    )}
                  </Avatar>
                </Link>
                <div>
                  <Link
                    href={`/profile/${post.userId}`}
                    className="font-semibold hover:text-primary"
                  >
                    {post.User?.name}
                  </Link>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3" />
                    {post.User?.location || 'Bangladesh'}
                  </p>
                  <Badge variant="secondary" className="mt-1.5">
                    {post.User?.role === 'STUDENT' ? 'Student' : 'Tutor'}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <Card>
            <CardContent className="space-y-3 p-6">
              {isTeacher && !isOwner && (
                interested ? (
                  <>
                    <div className="flex items-center gap-2 rounded-lg bg-success/10 p-3 text-sm font-medium text-success">
                      <CheckCircle2 className="h-4 w-4" /> You have applied
                    </div>
                    <Button variant="outline" className="w-full" onClick={withdraw}>
                      <X className="h-4 w-4" /> Withdraw application
                    </Button>
                  </>
                ) : (
                  <Button className="w-full" onClick={() => setApplyOpen(true)}>
                    Apply as tutor
                  </Button>
                )
              )}

              {isStudent && user && !isOwner && !post.booked && (
                <Button
                  variant="gradient"
                  className="w-full"
                  loading={paying}
                  onClick={pay}
                >
                  {!paying && <CreditCard className="h-4 w-4" />} Pay ৳{post.fees} &amp; book
                </Button>
              )}

              {post.booked && (
                <div className="rounded-lg bg-success/10 p-3 text-center text-sm font-medium text-success">
                  This tuition is already booked
                </div>
              )}

              {isOwner && (
                <>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      setEditForm({
                        description: post.description,
                        fees: post.fees,
                        preferableTime: post.preferableTime ?? '',
                      });
                      setEditOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" /> Edit post
                  </Button>
                  <Button
                    variant="destructive"
                    className="w-full"
                    onClick={() => setDeleteOpen(true)}
                  >
                    <Trash2 className="h-4 w-4" /> Delete post
                  </Button>
                </>
              )}
            </CardContent>
          </Card>

          <p className="px-2 text-xs leading-relaxed text-muted-foreground">
            Payments are processed securely via SSLCommerz. After a successful
            payment you can schedule your first session.
          </p>
        </div>
      </div>

      {/* Apply dialog */}
      <Dialog open={applyOpen} onOpenChange={setApplyOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Apply for this tuition</DialogTitle>
            <DialogDescription>
              Add a short note telling {post.User?.name?.split(' ')[0]} why you
              are a great fit.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="comment">Your note (optional)</Label>
            <Textarea
              id="comment"
              placeholder="Hi! I teach Mathematics to Class 9 students and have 4 years of experience…"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApplyOpen(false)}>
              Cancel
            </Button>
            <Button onClick={apply} loading={applying}>
              Send application
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit post</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={editForm.description}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, description: e.target.value }))
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="edit-fees">Fee (৳)</Label>
                <Input
                  id="edit-fees"
                  type="number"
                  value={editForm.fees}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, fees: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-time">Preferred time</Label>
                <Input
                  id="edit-time"
                  value={editForm.preferableTime}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, preferableTime: e.target.value }))
                  }
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button onClick={saveEdit}>Save changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete this post?</DialogTitle>
            <DialogDescription>
              This permanently removes the tuition request and all tutor
              applications. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              Keep post
            </Button>
            <Button variant="destructive" onClick={remove}>
              <Trash2 className="h-4 w-4" /> Delete forever
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function PostDetailPage() {
  return (
    <Suspense fallback={<FullPageLoader />}>
      <PostDetailInner />
    </Suspense>
  );
}
