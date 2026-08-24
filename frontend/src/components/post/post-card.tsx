'use client';

import Link from 'next/link';
import {
  Banknote,
  Bookmark,
  CalendarDays,
  CheckCircle2,
  Clock,
  Users,
} from 'lucide-react';
import { Avatar, AvatarFallback, Badge } from '@/components/ui/data-display';
import { useAuth } from '@/context/auth-provider';
import { useSavedPosts } from '@/hooks/use-saved-posts';
import type { Post } from '@/lib/types';
import { cn, formatDate, getProfileImage, timeAgo } from '@/lib/utils';

const DAY_MS = 24 * 60 * 60 * 1000;

export function PostCard({
  post,
  variant = 'list',
  showSave = true,
}: {
  post: Post;
  /** `grid` stretches to fill a fixed-height cell in a multi-column layout. */
  variant?: 'list' | 'grid';
  showSave?: boolean;
}) {
  const { user } = useAuth();
  const { isSaved, toggle } = useSavedPosts(user?.id);

  const applicants = post.TutorRequest?.length ?? 0;
  const applied = !!user && !!post.TutorRequest?.some((r) => r.userId === user.id);
  const isNew = Date.now() - new Date(post.createdAt).getTime() < DAY_MS;
  const saved = isSaved(post.id);

  return (
    <Link
      href={`/post/${post.id}`}
      className={cn('group block', variant === 'grid' && 'h-full')}
    >
      <div
        className={cn(
          'rounded-lg border bg-card p-4 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lifted active:translate-y-0',
          variant === 'grid' && 'flex h-full flex-col',
        )}
      >
        {/* Title row */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-[15px] font-semibold leading-tight">
              {post.subject} — {post.Class}
            </h3>
            <Badge variant="secondary" className="text-[11px]">
              {post.medium}
            </Badge>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <span className="text-xs text-muted-foreground">{timeAgo(post.createdAt)}</span>
            {showSave && user && (
              <button
                type="button"
                aria-label={saved ? 'Remove from saved' : 'Save this tuition'}
                aria-pressed={saved}
                title={saved ? 'Remove from saved' : 'Save for later'}
                onClick={(event) => {
                  // The whole card is a link — don't navigate on a save click.
                  event.preventDefault();
                  event.stopPropagation();
                  toggle(post.id);
                }}
                className={cn(
                  '-mr-1 rounded-md p-1.5 transition-colors',
                  saved
                    ? 'text-primary hover:bg-accent'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                )}
              >
                <Bookmark className={cn('h-4 w-4', saved && 'fill-current')} />
              </button>
            )}
          </div>
        </div>

        {/* Status badges — what a tutor needs before deciding to open the card */}
        {(applied || post.booked || isNew) && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {applied && (
              <Badge variant="success" className="text-[11px]">
                <CheckCircle2 className="h-3 w-3" /> Applied
              </Badge>
            )}
            {post.booked && (
              <Badge variant="secondary" className="text-[11px]">
                Booked
              </Badge>
            )}
            {isNew && !post.booked && (
              <Badge variant="accent" className="text-[11px]">
                New
              </Badge>
            )}
          </div>
        )}

        <p
          className={cn(
            'mt-2 line-clamp-2 text-[13px] leading-relaxed text-muted-foreground',
            variant === 'grid' && 'flex-1',
          )}
        >
          {post.description}
        </p>

        {/* Meta row */}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t pt-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5 font-semibold text-foreground">
            <Banknote className="h-3.5 w-3.5 text-primary" />৳{post.fees}
            <span className="font-normal text-muted-foreground">/mo</span>
          </span>
          {post.preferableTime && (
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" /> {post.preferableTime}
            </span>
          )}
          {post.preferableDate && (
            <span className="flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" />
              {formatDate(post.preferableDate)}
            </span>
          )}
          {post.TutorRequest && (
            <span className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" />
              {applicants} applied
            </span>
          )}
          <span className="ml-auto hidden items-center gap-1.5 font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100 sm:flex">
            View details →
          </span>
        </div>

        {/* Poster row */}
        <div className="mt-3 flex items-center gap-2.5 border-t pt-3">
          <Avatar className="h-7 w-7 rounded-md">
            {post.User?.profileImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={getProfileImage(post.User.profileImage)}
                alt={post.User.name}
                className="h-full w-full rounded-md object-cover"
              />
            ) : (
              <AvatarFallback name={post.User?.name} className="rounded-md text-[10px]" />
            )}
          </Avatar>
          <p className="text-xs">
            <span className="font-semibold">{post.User?.name}</span>
            <span className="text-muted-foreground">
              {' '}
              · {post.User?.location || 'Bangladesh'}
            </span>
          </p>
        </div>
      </div>
    </Link>
  );
}
