'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Bookmark,
  CheckCircle2,
  LayoutGrid,
  List,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/form-controls';
import { Badge, EmptyState, Skeleton } from '@/components/ui/data-display';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/layout/page-header';
import { PostCard } from '@/components/post/post-card';
import { FullPageLoader } from '@/components/ui/loader';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/overlays';
import { api, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/auth-provider';
import { useSavedPosts } from '@/hooks/use-saved-posts';
import type { Post } from '@/lib/types';
import { CLASSES, MEDIUMS, SUBJECTS, cn, parseFee } from '@/lib/utils';

const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'fee-desc', label: 'Highest fee' },
  { value: 'fee-asc', label: 'Lowest fee' },
  { value: 'applicants', label: 'Most applicants' },
] as const;

type SortValue = (typeof SORTS)[number]['value'];
type TabValue = 'all' | 'saved' | 'applied';

/** `useSearchParams` needs a Suspense boundary in the App Router. */
export default function HomePage() {
  return (
    <Suspense fallback={<FullPageLoader />}>
      <Feed />
    </Suspense>
  );
}

function Feed() {
  const { user, isStudent, isTeacher } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const { saved, count: savedCount } = useSavedPosts(user?.id);

  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  // Filter state lives in the URL so a filtered feed is shareable and survives
  // back-navigation from a post.
  const search = params.get('q') ?? '';
  const medium = params.get('medium') ?? 'all';
  const subject = params.get('subject') ?? 'all';
  const classLevel = params.get('class') ?? 'all';
  const sort = (params.get('sort') as SortValue) ?? 'newest';
  const view = params.get('view') === 'grid' ? 'grid' : 'list';
  const tab = (params.get('tab') as TabValue) ?? 'all';

  const setParams = useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (!value || value === 'all' || value === '') next.delete(key);
        else next.set(key, value);
      }
      const query = next.toString();
      router.replace(query ? `/home?${query}` : '/home', { scroll: false });
    },
    [params, router],
  );

  useEffect(() => {
    api
      .get('/posts')
      .then(({ data }) => setPosts(data.posts ?? []))
      .catch((error) => toast.error(getErrorMessage(error, 'Could not load tuitions')))
      .finally(() => setLoading(false));
  }, []);

  // The search box is local + debounced so typing doesn't rewrite the URL on
  // every keystroke; `search` stays the single source of truth.
  const [searchInput, setSearchInput] = useState(search);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    if (searchInput === search) return;
    const timer = setTimeout(() => setParams({ q: searchInput }), 300);
    return () => clearTimeout(timer);
  }, [searchInput, search, setParams]);

  // Open the filter panel automatically when arriving on a filtered URL.
  useEffect(() => {
    if (medium !== 'all' || subject !== 'all' || classLevel !== 'all') setShowFilters(true);
  }, [medium, subject, classLevel]);

  const appliedIds = useMemo(() => {
    if (!user) return new Set<string>();
    return new Set(
      posts
        .filter((post) => post.TutorRequest?.some((r) => r.userId === user.id))
        .map((post) => post.id),
    );
  }, [posts, user]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const result = posts.filter((post) => {
      if (
        q &&
        !`${post.subject} ${post.description} ${post.Class} ${post.User?.name}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      if (medium !== 'all' && post.medium !== medium) return false;
      if (subject !== 'all' && post.subject !== subject) return false;
      if (classLevel !== 'all' && post.Class !== classLevel) return false;
      if (tab === 'saved' && !saved.includes(post.id)) return false;
      if (tab === 'applied' && !appliedIds.has(post.id)) return false;
      return true;
    });

    const byDate = (a: Post, b: Post) => +new Date(a.createdAt) - +new Date(b.createdAt);
    switch (sort) {
      case 'oldest':
        return result.sort(byDate);
      case 'fee-asc':
        return result.sort((a, b) => parseFee(a.fees) - parseFee(b.fees));
      case 'fee-desc':
        return result.sort((a, b) => parseFee(b.fees) - parseFee(a.fees));
      case 'applicants':
        return result.sort(
          (a, b) => (b.TutorRequest?.length ?? 0) - (a.TutorRequest?.length ?? 0),
        );
      default:
        return result.sort((a, b) => byDate(b, a));
    }
  }, [posts, search, medium, subject, classLevel, sort, tab, saved, appliedIds]);

  const activeChips = [
    subject !== 'all' && { key: 'subject', label: subject },
    classLevel !== 'all' && { key: 'class', label: classLevel },
    medium !== 'all' && { key: 'medium', label: medium },
    search && { key: 'q', label: `“${search}”` },
  ].filter(Boolean) as { key: string; label: string }[];

  function clearAll() {
    router.replace('/home', { scroll: false });
  }

  return (
    <div className="container py-8 md:py-10">
      <PageHeader
        eyebrow={isTeacher ? 'Opportunities' : 'Community'}
        title={isTeacher ? 'Live tuition requests' : 'Tuition feed'}
        description={
          isTeacher
            ? 'Find students looking for a tutor and apply with a note.'
            : 'Browse what other students are asking for, or post your own request.'
        }
        actions={
          isStudent && (
            <Button asChild>
              <Link href="/create-post">
                <Plus className="h-4 w-4" /> Post a tuition
              </Link>
            </Button>
          )
        }
      />

      {/* Sticky control bar — sits directly under the h-14 navbar */}
      <div className="sticky top-14 z-30 -mx-4 mb-4 border-b bg-background/85 px-4 py-3 backdrop-blur-md md:-mx-6 md:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[12rem] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search subject, class, keyword…"
              className="pl-9"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>

          <Select value={sort} onValueChange={(value) => setParams({ sort: value })}>
            <SelectTrigger className="w-[9.5rem] shrink-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORTS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant={showFilters || activeChips.length > 0 ? 'secondary' : 'outline'}
            onClick={() => setShowFilters((v) => !v)}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span className="hidden sm:inline">Filters</span>
            {activeChips.length > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                {activeChips.length}
              </span>
            )}
          </Button>

          {/* View switcher */}
          <div className="hidden items-center rounded-md border bg-card p-0.5 shadow-soft sm:flex">
            {(['list', 'grid'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-label={`${mode} view`}
                aria-pressed={view === mode}
                onClick={() => setParams({ view: mode === 'list' ? null : mode })}
                className={cn(
                  'rounded p-1.5 transition-colors',
                  view === mode
                    ? 'bg-secondary text-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {mode === 'list' ? (
                  <List className="h-4 w-4" />
                ) : (
                  <LayoutGrid className="h-4 w-4" />
                )}
              </button>
            ))}
          </div>
        </div>

        {activeChips.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {activeChips.map((chip) => (
              <button key={chip.key} type="button" onClick={() => setParams({ [chip.key]: null })}>
                <Badge variant="secondary" className="cursor-pointer hover:bg-secondary/70">
                  {chip.label}
                  <X className="h-3 w-3" />
                </Badge>
              </button>
            ))}
            <button
              type="button"
              onClick={clearAll}
              className="ml-1 text-xs font-medium text-muted-foreground underline-offset-2 hover:underline"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {showFilters && (
        <div className="mb-6 grid animate-fade-in gap-3 rounded-lg border bg-card p-4 shadow-soft sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label className="text-xs">Medium</Label>
            <Select value={medium} onValueChange={(value) => setParams({ medium: value })}>
              <SelectTrigger>
                <SelectValue placeholder="All mediums" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All mediums</SelectItem>
                {MEDIUMS.map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Class</Label>
            <Select value={classLevel} onValueChange={(value) => setParams({ class: value })}>
              <SelectTrigger>
                <SelectValue placeholder="All classes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All classes</SelectItem>
                {CLASSES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Subject</Label>
            <Select value={subject} onValueChange={(value) => setParams({ subject: value })}>
              <SelectTrigger>
                <SelectValue placeholder="All subjects" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All subjects</SelectItem>
                {SUBJECTS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      {/* Tabs + result count */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs value={tab} onValueChange={(value) => setParams({ tab: value === 'all' ? null : value })}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="saved">
              <Bookmark className="h-3.5 w-3.5" /> Saved
              {savedCount > 0 && <span className="text-[11px]">({savedCount})</span>}
            </TabsTrigger>
            {isTeacher && (
              <TabsTrigger value="applied">
                <CheckCircle2 className="h-3.5 w-3.5" /> Applied
                {appliedIds.size > 0 && (
                  <span className="text-[11px]">({appliedIds.size})</span>
                )}
              </TabsTrigger>
            )}
          </TabsList>
        </Tabs>
        <p className="text-sm text-muted-foreground">
          {loading
            ? 'Loading…'
            : `${filtered.length} of ${posts.length} tuition${posts.length === 1 ? '' : 's'}`}
        </p>
      </div>

      {loading ? (
        <div className={cn('grid gap-3', view === 'grid' && 'sm:grid-cols-2 xl:grid-cols-3')}>
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={tab === 'saved' ? <Bookmark /> : <LayoutGrid />}
          title={
            tab === 'saved'
              ? 'Nothing saved yet'
              : tab === 'applied'
                ? "You haven't applied to anything yet"
                : 'No tuitions match your filters'
          }
          description={
            tab === 'saved'
              ? 'Tap the bookmark icon on a tuition to shortlist it for later.'
              : tab === 'applied'
                ? 'Apply to a request with a short note about how you would teach it.'
                : 'Try widening your search or clearing filters to see everything.'
          }
          action={
            tab === 'all' ? (
              <Button variant="outline" onClick={clearAll}>
                Clear filters
              </Button>
            ) : (
              <Button variant="outline" onClick={() => setParams({ tab: null })}>
                Show all tuitions
              </Button>
            )
          }
        />
      ) : (
        <div
          className={cn(
            'grid animate-fade-in gap-3',
            view === 'grid' && 'sm:grid-cols-2 xl:grid-cols-3',
          )}
        >
          {filtered.map((post) => (
            <PostCard key={post.id} post={post} variant={view} />
          ))}
        </div>
      )}
    </div>
  );
}
