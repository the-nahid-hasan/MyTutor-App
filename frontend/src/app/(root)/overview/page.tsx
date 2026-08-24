'use client';

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Banknote,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  GraduationCap,
  Inbox,
  MailWarning,
  Plus,
  Sparkles,
  Star,
  Users,
  Video,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Badge,
  EmptyState,
  Skeleton,
  StatCard,
} from '@/components/ui/data-display';
import { PageHeader } from '@/components/layout/page-header';
import {
  NextSessionCard,
  counterpart,
} from '@/components/meeting/next-session-card';
import { api } from '@/lib/api';
import { useAuth } from '@/context/auth-provider';
import { useSavedPosts } from '@/hooks/use-saved-posts';
import { useNow } from '@/hooks/use-now';
import type { Meeting, Payment, Post, Rating, TutorRequest } from '@/lib/types';
import {
  countdownTo,
  formatDate,
  formatTimeRange,
  getProfileImage,
  greeting,
  parseSkills,
  timeAgo,
} from '@/lib/utils';

interface OverviewData {
  myPosts: Post[];
  myRequests: TutorRequest[];
  meetings: Meeting[];
  payments: Payment[];
  ratings: Rating[];
  feed: Post[];
  skills: string[];
}

const EMPTY_DATA: OverviewData = {
  myPosts: [],
  myRequests: [],
  meetings: [],
  payments: [],
  ratings: [],
  feed: [],
  skills: [],
};

/** Response body of a settled request, or `undefined` if it rejected. */
function body(result: PromiseSettledResult<{ data: unknown }>): unknown {
  return result.status === 'fulfilled' ? result.value.data : undefined;
}

/** Pull an array out of a response body, tolerating a failed or odd payload. */
function list<T>(source: unknown, key?: string): T[] {
  const raw = key ? (source as Record<string, unknown> | undefined)?.[key] : source;
  return Array.isArray(raw) ? (raw as T[]) : [];
}

export default function OverviewPage() {
  const { user, isTeacher, isStudent } = useAuth();
  const { saved } = useSavedPosts(user?.id);
  const now = useNow(30_000);

  const [data, setData] = useState<OverviewData>(EMPTY_DATA);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) return;
    const teacher = user.role === 'TEACHER';

    // One failing endpoint (a 403 for an unverified account, say) must not
    // blank the whole page, so every request is independent.
    const results = await Promise.allSettled([
      teacher ? api.get('/posts/my-requests') : api.get(`/posts/my-post/${user.id}`),
      api.get(`/meeting/get/${user.id}/${user.role}`),
      api.get(`/payment/history/${user.id}`, { params: { role: user.role } }),
      api.get(`/rating/allRatingByUser/${user.id}`),
      api.get('/posts'),
      api.get(`/profile/${user.id}`),
    ]);

    const [mine, meetings, payments, ratings, feed, profile] = results;
    const mineBody = body(mine);
    const profileSkills = (
      body(profile) as { user?: { skills?: string | string[] | null } } | undefined
    )?.user?.skills;

    setData({
      myPosts: teacher ? [] : list<Post>(mineBody, 'posts'),
      myRequests: teacher ? list<TutorRequest>(mineBody, 'requests') : [],
      meetings: list<Meeting>(body(meetings)),
      payments: list<Payment>(body(payments), 'data'),
      ratings: list<Rating>(body(ratings), 'ratings'),
      feed: list<Post>(body(feed), 'posts'),
      skills: parseSkills(profileSkills),
    });
    setLoading(false);
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  /* --------------------------------- derived -------------------------------- */
  const { upcoming, completed } = useMemo(() => {
    const reference = now || Date.now();
    const sorted = [...data.meetings].sort((a, b) => +new Date(a.start) - +new Date(b.start));
    return {
      upcoming: sorted.filter((m) => new Date(m.end ?? m.start).getTime() >= reference),
      completed: sorted.filter((m) => new Date(m.end ?? m.start).getTime() < reference),
    };
  }, [data.meetings, now]);

  const money = useMemo(
    () =>
      data.payments
        .filter((p) => p.status === 'COMPLETED')
        .reduce((sum, p) => sum + (p.amount ?? 0), 0),
    [data.payments],
  );

  const averageRating = useMemo(() => {
    if (data.ratings.length === 0) return 0;
    return data.ratings.reduce((sum, r) => sum + r.rating, 0) / data.ratings.length;
  }, [data.ratings]);

  const totalApplicants = useMemo(
    () => data.myPosts.reduce((sum, post) => sum + (post.TutorRequest?.length ?? 0), 0),
    [data.myPosts],
  );

  /**
   * Open posts matching the tutor's own skills, minus anything already applied
   * to. `bySkill` says whether the list really is a skill match, so the heading
   * doesn't claim "Matched to Physics" while showing the fallback.
   */
  const recommended = useMemo(() => {
    if (!isTeacher) return { items: [] as Post[], bySkill: false };
    const appliedIds = new Set(data.myRequests.map((r) => r.postId));
    const skills = data.skills.map((skill) => skill.toLowerCase());
    const open = data.feed.filter((post) => !post.booked && !appliedIds.has(post.id));
    if (skills.length === 0) return { items: open.slice(0, 4), bySkill: false };
    const matched = open.filter((post) =>
      skills.some(
        (skill) =>
          post.subject?.toLowerCase().includes(skill) ||
          skill.includes(post.subject?.toLowerCase() ?? ''),
      ),
    );
    // Fall back to the newest open posts rather than showing nothing.
    return matched.length > 0
      ? { items: matched.slice(0, 4), bySkill: true }
      : { items: open.slice(0, 4), bySkill: false };
  }, [isTeacher, data.myRequests, data.skills, data.feed]);

  const savedPosts = useMemo(
    () => data.feed.filter((post) => saved.includes(post.id)),
    [data.feed, saved],
  );

  if (loading) return <OverviewSkeleton />;

  const nextSession = upcoming[0];

  return (
    <div className="container py-8 md:py-10">
      <PageHeader
        eyebrow={greeting()}
        title={user?.name?.split(' ')[0] ?? 'Welcome'}
        description={
          isTeacher
            ? 'Your applications, upcoming sessions and earnings at a glance.'
            : 'Your tuition requests, tutors and upcoming sessions at a glance.'
        }
        actions={
          <>
            {isStudent && (
              <Button asChild>
                <Link href="/create-post">
                  <Plus className="h-4 w-4" /> Post a tuition
                </Link>
              </Button>
            )}
            <Button variant="outline" asChild>
              <Link href="/home">
                {isTeacher ? 'Find tuitions' : 'Browse feed'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </>
        }
      />

      {user && !user.verified && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-warning/40 bg-warning/10 p-4">
          <div className="flex items-start gap-3">
            <MailWarning className="mt-0.5 h-5 w-5 shrink-0 text-yellow-700 dark:text-yellow-400" />
            <div>
              <p className="text-sm font-semibold">Verify your email to unlock everything</p>
              <p className="text-xs text-muted-foreground">
                Posting tuitions, applying and payments stay locked until your address is
                confirmed.
              </p>
            </div>
          </div>
          <Button size="sm" variant="outline" asChild>
            <Link href="/verify-email">Verify now</Link>
          </Button>
        </div>
      )}

      {nextSession ? (
        <div className="mb-6">
          <NextSessionCard meeting={nextSession} role={user?.role} />
        </div>
      ) : (
        <Card className="mb-6">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <Video className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-semibold">No sessions scheduled</p>
                <p className="text-xs text-muted-foreground">
                  {isTeacher
                    ? 'Apply to a tuition — sessions appear here once a student books you.'
                    : 'Once you book a tutor and pay, your first session shows up here.'}
                </p>
              </div>
            </div>
            <Button size="sm" variant="outline" asChild>
              <Link href={isTeacher ? '/home' : '/tutors'}>
                {isTeacher ? 'Browse tuitions' : 'Find a tutor'}
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Stats */}
      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {isTeacher ? (
          <>
            <StatCard
              label="Applications"
              value={data.myRequests.length}
              icon={<ClipboardList />}
              hint={`${data.myRequests.filter((r) => r.Post?.booked).length} led to a booking`}
            />
            <StatCard
              label="Sessions taught"
              value={completed.length}
              icon={<Video />}
              hint={`${upcoming.length} upcoming`}
            />
            <StatCard
              label="Rating"
              value={averageRating > 0 ? averageRating.toFixed(1) : '—'}
              icon={<Star />}
              hint={`${data.ratings.length} review${data.ratings.length === 1 ? '' : 's'}`}
            />
            <StatCard
              label="Earned"
              value={`৳${money.toLocaleString()}`}
              icon={<Banknote />}
              hint="Completed payments"
            />
          </>
        ) : (
          <>
            <StatCard
              label="My requests"
              value={data.myPosts.length}
              icon={<BookOpen />}
              hint={`${data.myPosts.filter((p) => !p.booked).length} still open`}
            />
            <StatCard
              label="Tutor applications"
              value={totalApplicants}
              icon={<Users />}
              hint="Across all your posts"
            />
            <StatCard
              label="Sessions done"
              value={completed.length}
              icon={<Video />}
              hint={`${upcoming.length} upcoming`}
            />
            <StatCard
              label="Spent"
              value={`৳${money.toLocaleString()}`}
              icon={<Banknote />}
              hint="Completed payments"
            />
          </>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* ------------------------------ main column ----------------------------- */}
        <div className="space-y-6 lg:col-span-2">
          {isTeacher ? (
            <>
              <Section
                title="My applications"
                icon={<ClipboardList className="h-4 w-4" />}
                action={
                  data.myRequests.length > 0 && (
                    <Button size="sm" variant="ghost" asChild>
                      <Link href="/home">
                        Find more <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  )
                }
              >
                {data.myRequests.length === 0 ? (
                  <EmptyState
                    icon={<Inbox />}
                    title="You haven't applied to anything yet"
                    description="Apply to a tuition request with a short note about how you'd teach it."
                    action={
                      <Button variant="outline" asChild>
                        <Link href="/home">Browse tuition requests</Link>
                      </Button>
                    }
                  />
                ) : (
                  <ul className="divide-y">
                    {data.myRequests.slice(0, 6).map((request) => (
                      <li key={request.id}>
                        <Link
                          href={`/post/${request.postId}`}
                          className="flex items-start justify-between gap-3 py-3 transition-colors hover:text-primary"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">
                              {request.Post
                                ? `${request.Post.subject} — ${request.Post.Class}`
                                : 'Tuition request'}
                            </p>
                            {request.comment && (
                              <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                                “{request.comment}”
                              </p>
                            )}
                            <p className="mt-1 text-[11px] text-muted-foreground">
                              Applied {timeAgo(request.createdAt)}
                              {request.Post?.fees && ` · ৳${request.Post.fees}/mo`}
                            </p>
                          </div>
                          <Badge
                            variant={request.Post?.booked ? 'success' : 'secondary'}
                            className="shrink-0"
                          >
                            {request.Post?.booked ? 'Booked' : 'Pending'}
                          </Badge>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Section>

              <Section
                title="Recommended for you"
                icon={<Sparkles className="h-4 w-4" />}
                description={
                  recommended.bySkill
                    ? `Matched to ${data.skills.slice(0, 3).join(', ')}`
                    : data.skills.length > 0
                      ? 'Nothing matches your skills yet — here are the newest open tuitions'
                      : 'Add skills to your profile for sharper matches'
                }
              >
                {recommended.items.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No open tuitions right now — check back soon.
                  </p>
                ) : (
                  <ul className="divide-y">
                    {recommended.items.map((post) => (
                      <li key={post.id}>
                        <Link
                          href={`/post/${post.id}`}
                          className="flex items-center justify-between gap-3 py-3 transition-colors hover:text-primary"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">
                              {post.subject} — {post.Class}
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              ৳{post.fees}/mo · {post.medium} ·{' '}
                              {post.TutorRequest?.length ?? 0} applied
                            </p>
                          </div>
                          <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Section>
            </>
          ) : (
            <Section
              title="My tuition requests"
              icon={<BookOpen className="h-4 w-4" />}
              action={
                data.myPosts.length > 0 && (
                  <Button size="sm" variant="ghost" asChild>
                    <Link href="/create-post">
                      <Plus className="h-3.5 w-3.5" /> New
                    </Link>
                  </Button>
                )
              }
            >
              {data.myPosts.length === 0 ? (
                <EmptyState
                  icon={<BookOpen />}
                  title="No tuition requests yet"
                  description="Describe what you need help with and tutors will apply to you."
                  action={
                    <Button asChild>
                      <Link href="/create-post">
                        <Plus className="h-4 w-4" /> Post a tuition
                      </Link>
                    </Button>
                  }
                />
              ) : (
                <ul className="divide-y">
                  {data.myPosts.slice(0, 6).map((post) => {
                    const applicants = post.TutorRequest?.length ?? 0;
                    return (
                      <li key={post.id}>
                        <Link
                          href={`/post/${post.id}`}
                          className="flex items-center justify-between gap-3 py-3 transition-colors hover:text-primary"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">
                              {post.subject} — {post.Class}
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              ৳{post.fees}/mo · posted {timeAgo(post.createdAt)}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <Badge variant={applicants > 0 ? 'accent' : 'secondary'}>
                              <Users className="h-3 w-3" /> {applicants}
                            </Badge>
                            <Badge variant={post.booked ? 'success' : 'outline'}>
                              {post.booked ? 'Booked' : 'Open'}
                            </Badge>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Section>
          )}
        </div>

        {/* ------------------------------- right rail ------------------------------ */}
        <div className="space-y-6">
          <Section
            title="Upcoming sessions"
            icon={<CalendarDays className="h-4 w-4" />}
            action={
              upcoming.length > 0 && (
                <Button size="sm" variant="ghost" asChild>
                  <Link href="/meeting">All</Link>
                </Button>
              )
            }
          >
            {upcoming.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">Nothing scheduled.</p>
            ) : (
              <ul className="divide-y">
                {upcoming.slice(0, 4).map((meeting) => {
                  const other = counterpart(meeting, user?.role);
                  return (
                    <li key={meeting.id} className="flex items-center gap-3 py-3">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={getProfileImage(other?.profileImage)} alt="" />
                        <AvatarFallback name={other?.name} />
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {meeting.Post?.subject ?? meeting.title}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {formatDate(meeting.start)} ·{' '}
                          {formatTimeRange(meeting.start, meeting.end)}
                        </p>
                      </div>
                      {now > 0 && (
                        <span className="shrink-0 text-[11px] font-medium text-primary">
                          {countdownTo(meeting.start, meeting.end)}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>

          <Section
            title="Recent payments"
            icon={<CreditCard className="h-4 w-4" />}
            action={
              data.payments.length > 0 && (
                <Button size="sm" variant="ghost" asChild>
                  <Link href="/payment-history">All</Link>
                </Button>
              )
            }
          >
            {data.payments.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">No payments yet.</p>
            ) : (
              <ul className="divide-y">
                {data.payments.slice(0, 3).map((payment) => (
                  <li key={payment.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {payment.Post?.subject ?? payment.paymentMethod}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {formatDate(payment.createdAt)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-semibold">
                        ৳{payment.amount?.toLocaleString()}
                      </p>
                      <Badge
                        variant={
                          payment.status === 'COMPLETED'
                            ? 'success'
                            : payment.status === 'PENDING'
                              ? 'warning'
                              : 'destructive'
                        }
                        className="mt-0.5 text-[10px]"
                      >
                        {payment.status}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section
            title="Saved tuitions"
            icon={<Star className="h-4 w-4" />}
            description="Kept on this device"
            action={
              savedPosts.length > 0 && (
                <Button size="sm" variant="ghost" asChild>
                  <Link href="/saved">All</Link>
                </Button>
              )
            }
          >
            {savedPosts.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">
                Bookmark a tuition from the feed to shortlist it here.
              </p>
            ) : (
              <ul className="divide-y">
                {savedPosts.slice(0, 3).map((post) => (
                  <li key={post.id}>
                    <Link
                      href={`/post/${post.id}`}
                      className="flex items-center justify-between gap-3 py-3 transition-colors hover:text-primary"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">
                          {post.subject} — {post.Class}
                        </span>
                        <span className="block text-[11px] text-muted-foreground">
                          ৳{post.fees}/mo
                        </span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          {isTeacher && data.ratings.length > 0 && (
            <Section title="Latest reviews" icon={<Star className="h-4 w-4" />}>
              <ul className="divide-y">
                {data.ratings.slice(0, 3).map((review) => (
                  <li key={review.id} className="py-3">
                    <div className="flex items-center gap-2">
                      <span className="flex items-center gap-0.5 text-amber-500">
                        {Array.from({ length: review.rating }).map((_, i) => (
                          <Star key={i} className="h-3 w-3 fill-current" />
                        ))}
                      </span>
                      <span className="truncate text-xs font-medium">
                        {review.ratingByUser?.name ?? 'A student'}
                      </span>
                    </div>
                    {review.review && (
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                        {review.review}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {isTeacher && data.ratings.length === 0 && (
            <Section title="Reviews" icon={<GraduationCap className="h-4 w-4" />}>
              <p className="py-4 text-sm text-muted-foreground">
                Reviews appear after you finish your first session.
              </p>
            </Section>
          )}

          {!isTeacher && completed.length > 0 && (
            <Section title="Rate your sessions" icon={<CheckCircle2 className="h-4 w-4" />}>
              <p className="py-2 text-sm text-muted-foreground">
                {completed.filter((m) => !m.Rating?.some((r) => r.ratingBy === user?.id)).length}{' '}
                completed session(s) still need a review.
              </p>
              <Button size="sm" variant="outline" asChild className="mt-1">
                <Link href="/meeting">Leave a review</Link>
              </Button>
            </Section>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------- primitives ------------------------------- */
function Section({
  title,
  icon,
  description,
  action,
  children,
}: {
  title: string;
  icon?: ReactNode;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card>
      <div className="flex items-start justify-between gap-3 border-b p-5">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <span className="text-muted-foreground">{icon}</span>
            {title}
          </h2>
          {description && (
            <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
          )}
        </div>
        {action}
      </div>
      <CardContent className="pt-1">{children}</CardContent>
    </Card>
  );
}

function OverviewSkeleton() {
  return (
    <div className="container space-y-6 py-8 md:py-10">
      <div className="space-y-2">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-9 w-52" />
      </div>
      <Skeleton className="h-36" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-72 lg:col-span-2" />
        <Skeleton className="h-72" />
      </div>
    </div>
  );
}
