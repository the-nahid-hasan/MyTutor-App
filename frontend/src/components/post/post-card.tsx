'use client';

import Link from 'next/link';
import {
  Banknote,
  BookOpen,
  CalendarDays,
  Clock,
  MapPin,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/data-display';
import { Avatar, AvatarFallback } from '@/components/ui/data-display';
import type { Post } from '@/lib/types';
import { cn, formatDate, getProfileImage, timeAgo } from '@/lib/utils';

export function PostCard({ post }: { post: Post }) {
  return (
    <Link href={`/post/${post.id}`} className="group block">
      <div className="rounded-lg border bg-card p-4 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lifted active:translate-y-0">
        {/* Title row */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-[15px] font-semibold leading-tight">
              {post.subject} — {post.Class}
            </h3>
            <Badge variant="secondary" className="text-[11px]">{post.medium}</Badge>
          </div>
          <span className="shrink-0 text-xs text-muted-foreground">
            {timeAgo(post.createdAt)}
          </span>
        </div>

        <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">
          {post.description}
        </p>

        {/* Meta row */}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t pt-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5 font-semibold text-foreground">
            <Banknote className="h-3.5 w-3.5 text-primary" />
            ৳{post.fees}<span className="font-normal text-muted-foreground">/mo</span>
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
              {post.TutorRequest.length} applied
            </span>
          )}
          <span className="ml-auto flex items-center gap-1.5 font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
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
              {' '}· {post.User?.location || 'Bangladesh'}
            </span>
          </p>
        </div>
      </div>
    </Link>
  );
}
