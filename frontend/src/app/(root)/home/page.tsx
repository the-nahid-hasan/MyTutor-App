'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Filter, LayoutGrid, Plus, Search, SlidersHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/form-controls';
import { Badge, EmptyState, Skeleton } from '@/components/ui/data-display';
import { PostCard } from '@/components/post/post-card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/overlays';
import { api, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/auth-provider';
import type { Post } from '@/lib/types';
import { CLASSES, MEDIUMS, SUBJECTS } from '@/lib/utils';

export default function HomePage() {
  const { user, isStudent } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [medium, setMedium] = useState('all');
  const [subject, setSubject] = useState('all');
  const [classLevel, setClassLevel] = useState('all');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    api
      .get('/posts')
      .then(({ data }) => setPosts(data.posts ?? []))
      .catch((error) => toast.error(getErrorMessage(error, 'Could not load tuitions')))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((post) => {
      if (q && !`${post.subject} ${post.description} ${post.Class} ${post.User?.name}`
        .toLowerCase()
        .includes(q)) {
        return false;
      }
      if (medium !== 'all' && post.medium !== medium) return false;
      if (subject !== 'all' && post.subject !== subject) return false;
      if (classLevel !== 'all' && post.Class !== classLevel) return false;
      return true;
    });
  }, [posts, search, medium, subject, classLevel]);

  const hasFilters = medium !== 'all' || subject !== 'all' || classLevel !== 'all';

  return (
    <div className="container py-8 md:py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight md:text-3xl">
            {user?.role === 'TEACHER' ? 'Live tuition requests' : 'Tuition feed'}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {user?.role === 'TEACHER'
              ? 'Find students looking for a tutor and apply with a note.'
              : 'Browse what other students are asking for, or post your own request.'}
          </p>
        </div>
        {isStudent && (
          <Button asChild>
            <Link href="/create-post">
              <Plus className="h-4 w-4" /> Post a tuition
            </Link>
          </Button>
        )}
      </div>

      {/* Search + filter bar */}
      <div className="mb-6 flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search subject, class, keyword…"
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Button
          variant={showFilters || hasFilters ? 'secondary' : 'outline'}
          onClick={() => setShowFilters((v) => !v)}
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span className="hidden sm:inline">Filters</span>
          {hasFilters && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
        </Button>
      </div>

      {showFilters && (
        <div className="mb-6 grid animate-fade-in gap-3 rounded-xl border bg-card p-4 shadow-soft sm:grid-cols-3 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label className="text-xs">Medium</Label>
            <Select value={medium} onValueChange={setMedium}>
              <SelectTrigger>
                <SelectValue placeholder="All mediums" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All mediums</SelectItem>
                {MEDIUMS.map((m) => (
                  <SelectItem key={m} value={m}>{m}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Class</Label>
            <Select value={classLevel} onValueChange={setClassLevel}>
              <SelectTrigger>
                <SelectValue placeholder="All classes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All classes</SelectItem>
                {CLASSES.map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Subject</Label>
            <Select value={subject} onValueChange={setSubject}>
              <SelectTrigger>
                <SelectValue placeholder="All subjects" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All subjects</SelectItem>
                {SUBJECTS.map((s) => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end">
            <Button
              variant="ghost"
              className="w-full"
              onClick={() => {
                setMedium('all');
                setSubject('all');
                setClassLevel('all');
                setSearch('');
              }}
            >
              Reset all
            </Button>
          </div>
        </div>
      )}

      {/* Results */}
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {loading ? 'Loading…' : `${filtered.length} tuition${filtered.length === 1 ? '' : 's'} found`}
        </p>
        {hasFilters && (
          <Badge
            variant="secondary"
            className="cursor-pointer"
            onClick={() => {
              setMedium('all');
              setSubject('all');
              setClassLevel('all');
            }}
          >
            <Filter className="h-3 w-3" /> Clear filters
          </Badge>
        )}
      </div>

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<LayoutGrid />}
          title="No tuitions match your filters"
          description="Try widening your search or clearing filters to see everything."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setSearch('');
                setMedium('all');
                setSubject('all');
                setClassLevel('all');
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="grid animate-fade-in gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </div>
  );
}
