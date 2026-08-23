'use client';

import Link from 'next/link';
import {
  Banknote,
  BookOpen,
  CalendarDays,
  Clock,
  GraduationCap,
  MapPin,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/data-display';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/data-display';
import type { Post } from '@/lib/types';
import { cn, formatDate, getProfileImage, timeAgo } from '@/lib/utils';

export function PostCard({ post }: { post: Post }) {
  return (
    <Link href={`/post/${post.id}`} className="group block">
      <Card className="h-full transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-lifted">
        <CardContent className="flex h-full flex-col p-5">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="accent">{post.subject}</Badge>
              <Badge variant="secondary">{post.Class}</Badge>
            </div>
            <span className="shrink-0 text-xs text-muted-foreground">
              {timeAgo(post.createdAt)}
            </span>
          </div>

          <p className="line-clamp-2 flex-1 text-sm leading-relaxed text-foreground/90">
            {post.description}
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5 text-primary/70" /> {post.medium}
            </span>
            <span className="flex items-center gap-1.5">
              <Banknote className="h-3.5 w-3.5 text-primary/70" /> ৳{post.fees}
              <span className="text-[10px]">/month</span>
            </span>
            {post.preferableTime && (
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-primary/70" /> {post.preferableTime}
              </span>
            )}
            {post.preferableDate && (
              <span className="flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5 text-primary/70" />
                {formatDate(post.preferableDate)}
              </span>
            )}
            {post.TutorRequest && (
              <span className="flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-primary/70" />
                {post.TutorRequest.length} applied
              </span>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between border-t pt-4">
            <div className="flex items-center gap-2.5">
              <Avatar className="h-8 w-8">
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
              <div>
                <p className="text-xs font-semibold leading-tight">{post.User?.name}</p>
                <p className="text-[11px] leading-tight text-muted-foreground">
                  {post.User?.location || 'Bangladesh'}
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold text-primary transition-transform group-hover:translate-x-0.5">
              View details →
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
