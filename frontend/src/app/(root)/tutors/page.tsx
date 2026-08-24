'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { GraduationCap, MessageSquarePlus, Search, Star, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/form-controls';
import {
  Avatar,
  AvatarFallback,
  Badge,
  EmptyState,
  Skeleton,
} from '@/components/ui/data-display';
import { Card, CardContent } from '@/components/ui/card';
import { api, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/auth-provider';
import type { Tutor } from '@/lib/types';
import { getProfileImage } from '@/lib/utils';

export default function TutorsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [tutors, setTutors] = useState<Tutor[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [minRating, setMinRating] = useState(0);
  const [connecting, setConnecting] = useState<string | null>(null);

  useEffect(() => {
    api
      .get('/profile/allTutors')
      .then(({ data }) => setTutors(data.tutors ?? []))
      .catch((error) => toast.error(getErrorMessage(error, 'Could not load tutors')))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tutors.filter((tutor) => {
      if (q && !`${tutor.name} ${tutor.skills ?? ''}`.toLowerCase().includes(q)) {
        return false;
      }
      if (tutor.averageRating < minRating) return false;
      return true;
    });
  }, [tutors, search, minRating]);

  async function connect(tutorId: string) {
    setConnecting(tutorId);
    try {
      await api.post(`/chat/users/connect/${tutorId}`);
      toast.success('Connected! Opening chats…');
      router.push('/chats');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not start conversation'));
    } finally {
      setConnecting(null);
    }
  }

  return (
    <div className="container py-8 md:py-10">
      <div className="mb-8">
        <h1 className="font-display text-2xl font-bold tracking-tight md:text-3xl">
          Find your tutor
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Browse verified tutors by name, skills and ratings, then start a chat.
        </p>
      </div>

      <div className="mb-6 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name or skill…"
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-1.5">
          {[0, 3, 4, 4.5].map((rating) => (
            <Button
              key={rating}
              size="sm"
              variant={minRating === rating ? 'secondary' : 'outline'}
              className="h-10"
              onClick={() => setMinRating(rating)}
            >
              {rating === 0 ? (
                'Any'
              ) : (
                <>
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {rating}+
                </>
              )}
            </Button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-44" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<GraduationCap />}
          title="No tutors found"
          description="Try a different name, skill or lower the rating filter."
        />
      ) : (
        <div className="grid animate-fade-in gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((tutor) => (
            <Card key={tutor.id} className="transition-shadow hover:shadow-lifted">
              <CardContent className="p-5">
                <div className="flex items-start gap-4">
                  <Link href={`/profile/${tutor.id}`}>
                    <Avatar className="h-14 w-14 border">
                      {tutor.profileImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={getProfileImage(tutor.profileImage)}
                          alt={tutor.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <AvatarFallback name={tutor.name} />
                      )}
                    </Avatar>
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/profile/${tutor.id}`}
                      className="font-semibold hover:text-primary"
                    >
                      {tutor.name}
                    </Link>
                    <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {tutor.averageRating > 0
                          ? tutor.averageRating.toFixed(1)
                          : 'New'}
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        {tutor.totalRatings} review{tutor.totalRatings === 1 ? '' : 's'}
                      </span>
                    </div>
                  </div>
                </div>

                {tutor.skills && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {tutor.skills
                      .split('#')
                      .filter(Boolean)
                      .slice(0, 4)
                      .map((skill) => (
                        <Badge key={skill} variant="accent">{skill}</Badge>
                      ))}
                  </div>
                )}

                {tutor.id !== user?.id && (
                  <Button
                    className="mt-4 w-full"
                    variant="outline"
                    loading={connecting === tutor.id}
                    onClick={() => connect(tutor.id)}
                  >
                    <MessageSquarePlus className="h-4 w-4" /> Chat with tutor
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
