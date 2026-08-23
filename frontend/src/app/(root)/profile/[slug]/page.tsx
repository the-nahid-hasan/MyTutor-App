'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import {
  Camera,
  CheckCircle2,
  GraduationCap,
  Image as ImageIcon,
  Pencil,
  Star,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input, Label, Textarea } from '@/components/ui/form-controls';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Avatar,
  AvatarFallback,
  Badge,
  EmptyState,
} from '@/components/ui/data-display';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/overlays';
import { FullPageLoader } from '@/components/ui/loader';
import { api, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/auth-provider';
import type { Rating, User } from '@/lib/types';
import { formatDate, getProfileImage, initials } from '@/lib/utils';

interface ProfileUser extends Omit<User, 'education' | 'skills'> {
  education: string[];
  skills: string[];
}

export default function ProfilePage() {
  const { slug } = useParams<{ slug: string }>();
  const { user, updateUser } = useAuth();
  const [profile, setProfile] = useState<ProfileUser | null>(null);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    bio: '',
    location: '',
    phone: '',
    skills: '',
    education: '',
  });

  const coverRef = useRef<HTMLInputElement>(null);
  const avatarRef = useRef<HTMLInputElement>(null);

  const isOwn = user?.id === slug;

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.get(`/profile/${slug}`).catch(() => {
        setNotFound(true);
        return null;
      }),
      api.get(`/rating/allRatingByUser/${slug}`).catch(() => null),
    ]).then(([profileRes, ratingsRes]) => {
      if (profileRes?.data?.user) {
        setProfile(profileRes.data.user);
        setRatings(ratingsRes?.data?.ratings ?? []);
      }
      setLoading(false);
    });
  }, [slug]);

  function openEdit() {
    if (!profile) return;
    setEditForm({
      name: profile.name ?? '',
      bio: profile.bio ?? '',
      location: profile.location ?? '',
      phone: profile.phone ?? '',
      skills: (profile.skills ?? []).join(', '),
      education: (profile.education ?? []).join(', '),
    });
    setEditOpen(true);
  }

  async function saveEdit() {
    setSaving(true);
    try {
      await api.post('/profile/update-profile', {
        name: editForm.name,
        bio: editForm.bio,
        location: editForm.location,
        phone: editForm.phone,
        skills: editForm.skills.split(',').map((s) => s.trim()).filter(Boolean),
        education: editForm.education
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      toast.success('Profile updated');
      setEditOpen(false);
      updateUser({ name: editForm.name, bio: editForm.bio });
      const { data } = await api.get(`/profile/${slug}`);
      setProfile(data.user);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not update profile'));
    } finally {
      setSaving(false);
    }
  }

  async function uploadImage(
    file: File,
    endpoint: 'update-image' | 'update-cover',
  ) {
    const fd = new FormData();
    fd.append(endpoint === 'update-image' ? 'profilePic' : 'coverPhoto', file);
    try {
      await api.post(`/profile/${endpoint}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Image updated');
      const { data } = await api.get(`/profile/${slug}`);
      setProfile(data.user);
      updateUser({
        profileImage: data.user.profileImage,
        coverImage: data.user.coverImage,
      });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Upload failed'));
    }
  }

  if (loading) return <FullPageLoader />;
  if (notFound || !profile) {
    return (
      <div className="container py-16">
        <EmptyState title="User not found" description="This profile does not exist." />
      </div>
    );
  }

  const averageRating =
    ratings.length > 0
      ? ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length
      : 0;

  return (
    <div className="container max-w-4xl py-8 md:py-10">
      {/* Cover + identity */}
      <div className="overflow-hidden rounded-xl border bg-card shadow-soft">
        <div className="relative h-40 bg-gradient-to-br from-primary to-indigo-500 md:h-52">
          {profile.coverImage && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={getProfileImage(profile.coverImage)}
              alt="Cover"
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          {isOwn && (
            <>
              <input
                ref={coverRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadImage(file, 'update-cover');
                }}
              />
              <button
                className="absolute right-4 top-4 flex items-center gap-2 rounded-lg bg-black/40 px-3 py-1.5 text-xs font-medium text-white backdrop-blur transition-colors hover:bg-black/60"
                onClick={() => coverRef.current?.click()}
              >
                <ImageIcon className="h-3.5 w-3.5" /> Change cover
              </button>
            </>
          )}
        </div>

        <div className="px-6 pb-6">
          <div className="-mt-12 flex flex-wrap items-end justify-between gap-4">
            <div className="relative">
              <Avatar className="h-24 w-24 border-4 border-card">
                {profile.profileImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={getProfileImage(profile.profileImage)}
                    alt={profile.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <AvatarFallback name={profile.name} />
                )}
              </Avatar>
              {isOwn && (
                <>
                  <input
                    ref={avatarRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) uploadImage(file, 'update-image');
                    }}
                  />
                  <button
                    aria-label="Change photo"
                    className="absolute bottom-1 right-1 rounded-full bg-primary p-2 text-primary-foreground shadow-soft transition-transform hover:scale-105"
                    onClick={() => avatarRef.current?.click()}
                  >
                    <Camera className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
            {isOwn && (
              <Button variant="outline" onClick={openEdit}>
                <Pencil className="h-4 w-4" /> Edit profile
              </Button>
            )}
          </div>

          <div className="mt-4">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-bold">{profile.name}</h1>
              <Badge variant={profile.role === 'TEACHER' ? 'accent' : 'secondary'}>
                {profile.role === 'TEACHER' ? 'Tutor' : profile.role === 'ADMIN' ? 'Admin' : 'Student'}
              </Badge>
              {profile.verified && (
                <Badge variant="success">
                  <CheckCircle2 className="h-3 w-3" /> Verified
                </Badge>
              )}
            </div>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {profile.location || 'Bangladesh'} · Joined {formatDate(profile.createdAt)}
            </p>
          </div>
        </div>
      </div>

      {/* Details */}
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">About</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {profile.bio || 'No bio yet.'}
            </p>
            {profile.phone && (
              <p className="mt-4 border-t pt-4 text-sm">
                <span className="text-muted-foreground">Phone: </span>
                {profile.phone}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Skills &amp; education</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {profile.skills?.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {profile.skills.map((skill) => (
                  <Badge key={skill} variant="accent">{skill}</Badge>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No skills listed.</p>
            )}
            {profile.education?.length > 0 && (
              <div className="space-y-2 border-t pt-4">
                {profile.education.map((edu) => (
                  <p key={edu} className="flex items-center gap-2 text-sm">
                    <GraduationCap className="h-4 w-4 text-primary/70" />
                    {edu}
                  </p>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Reviews (teachers) */}
      {profile.role === 'TEACHER' && (
        <Card className="mt-6">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Reviews</CardTitle>
            {ratings.length > 0 && (
              <div className="flex items-center gap-1.5 text-sm">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                <span className="font-bold">{averageRating.toFixed(1)}</span>
                <span className="text-muted-foreground">
                  ({ratings.length})
                </span>
              </div>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            {ratings.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No reviews yet.
              </p>
            ) : (
              ratings.map((rating) => (
                <div key={rating.id} className="rounded-lg border p-4">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold">
                      {rating.ratingByUser?.name ?? 'Student'}
                    </p>
                    <div className="flex gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${
                            i < rating.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-muted-foreground/40'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  {rating.review && (
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {rating.review}
                    </p>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {/* Edit dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit profile</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input
                  value={editForm.name}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, name: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Phone</Label>
                <Input
                  value={editForm.phone}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, phone: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Location</Label>
              <Input
                value={editForm.location}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, location: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Bio</Label>
              <Textarea
                value={editForm.bio}
                onChange={(e) => setEditForm((f) => ({ ...f, bio: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Skills (comma separated)</Label>
              <Input
                placeholder="Mathematics, Physics"
                value={editForm.skills}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, skills: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Education (comma separated)</Label>
              <Input
                placeholder="BSc in Physics, DU"
                value={editForm.education}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, education: e.target.value }))
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button onClick={saveEdit} loading={saving}>
              Save profile
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
