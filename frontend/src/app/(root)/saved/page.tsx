'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Bookmark, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { EmptyState, Skeleton } from '@/components/ui/data-display';
import { PageHeader } from '@/components/layout/page-header';
import { PostCard } from '@/components/post/post-card';
import { api, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/auth-provider';
import { useSavedPosts } from '@/hooks/use-saved-posts';
import type { Post } from '@/lib/types';

export default function SavedPage() {
  const { user } = useAuth();
  const { saved, clear } = useSavedPosts(user?.id);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/posts')
      .then(({ data }) => setPosts(data.posts ?? []))
      .catch((error) => toast.error(getErrorMessage(error, 'Could not load tuitions')))
      .finally(() => setLoading(false));
  }, []);

  // Keep the shortlist's own order (newest bookmark first) rather than the feed's.
  const savedPosts = useMemo(() => {
    const byId = new Map(posts.map((post) => [post.id, post]));
    return saved.map((id) => byId.get(id)).filter((post): post is Post => !!post);
  }, [posts, saved]);

  const missing = saved.length - savedPosts.length;

  return (
    <div className="container py-8 md:py-10">
      <PageHeader
        eyebrow="Shortlist"
        title="Saved tuitions"
        description="Bookmarked on this device — they aren't synced to your account."
        actions={
          saved.length > 0 && (
            <Button
              variant="outline"
              onClick={() => {
                clear();
                toast.success('Shortlist cleared');
              }}
            >
              <Trash2 className="h-4 w-4" /> Clear all
            </Button>
          )
        }
      />

      {loading ? (
        <div className="grid gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      ) : savedPosts.length === 0 ? (
        <EmptyState
          icon={<Bookmark />}
          title="Nothing saved yet"
          description="Tap the bookmark icon on any tuition in the feed to shortlist it for later."
          action={
            <Button asChild>
              <Link href="/home">Browse tuitions</Link>
            </Button>
          }
        />
      ) : (
        <>
          <p className="mb-4 text-sm text-muted-foreground">
            {savedPosts.length} saved tuition{savedPosts.length === 1 ? '' : 's'}
            {missing > 0 && ` · ${missing} no longer available`}
          </p>
          <div className="grid animate-fade-in gap-3">
            {savedPosts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
