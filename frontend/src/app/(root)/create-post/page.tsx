'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Banknote, CalendarDays, Clock, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input, Label, Textarea, FieldError } from '@/components/ui/form-controls';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/overlays';
import { api, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/auth-provider';
import { CLASSES, MEDIUMS, SUBJECTS } from '@/lib/utils';

export default function CreatePostPage() {
  const { user } = useAuth();
  const router = useRouter();

  const [form, setForm] = useState({
    medium: '',
    selectedClass: '',
    subject: '',
    fees: '',
    description: '',
    preferableTime: '',
    preferableDate: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: '' }));
  }

  async function submit() {
    const next: Record<string, string> = {};
    if (!form.medium) next.medium = 'Select a medium';
    if (!form.selectedClass) next.selectedClass = 'Select a class';
    if (!form.subject) next.subject = 'Select a subject';
    if (!form.fees || Number(form.fees) <= 0) next.fees = 'Enter a monthly fee';
    if (form.description.trim().length < 20) {
      next.description = 'Describe your needs in at least 20 characters';
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      await api.post('/posts', {
        ...form,
        preferableTime: form.preferableTime || undefined,
        preferableDate: form.preferableDate || undefined,
      });
      toast.success('Tuition posted! Tutors can now apply.');
      router.push('/home');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not create post'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container max-w-2xl py-8 md:py-12">
      <div className="mb-8">
        <h1 className="font-display text-2xl font-bold tracking-tight md:text-3xl">
          Post a tuition request
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Tell tutors what you need, {user?.name?.split(' ')[0]}. The more
          detail, the better the matches.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
          <CardDescription>This information is shown to all tutors.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Medium</Label>
              <Select value={form.medium} onValueChange={(v) => set('medium', v)}>
                <SelectTrigger>
                  <SelectValue placeholder="e.g. English Version" />
                </SelectTrigger>
                <SelectContent>
                  {MEDIUMS.map((m) => (
                    <SelectItem key={m} value={m}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={errors.medium} />
            </div>
            <div className="space-y-2">
              <Label>Class</Label>
              <Select
                value={form.selectedClass}
                onValueChange={(v) => set('selectedClass', v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="e.g. Class 9" />
                </SelectTrigger>
                <SelectContent>
                  {CLASSES.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={errors.selectedClass} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Subject</Label>
              <Select value={form.subject} onValueChange={(v) => set('subject', v)}>
                <SelectTrigger>
                  <SelectValue placeholder="e.g. Mathematics" />
                </SelectTrigger>
                <SelectContent>
                  {SUBJECTS.map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={errors.subject} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fees" className="flex items-center gap-1.5">
                <Banknote className="h-3.5 w-3.5" /> Monthly fee (৳)
              </Label>
              <Input
                id="fees"
                type="number"
                min={0}
                placeholder="e.g. 3000"
                value={form.fees}
                onChange={(e) => set('fees', e.target.value)}
              />
              <FieldError message={errors.fees} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description" className="flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5" /> Description
            </Label>
            <Textarea
              id="description"
              placeholder="Where do you need tuition, how many days a week, any specific goals…"
              className="min-h-[120px]"
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
            />
            <FieldError message={errors.description} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="time" className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" /> Preferred time
              </Label>
              <Input
                id="time"
                placeholder="e.g. evening"
                value={form.preferableTime}
                onChange={(e) => set('preferableTime', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="date" className="flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5" /> Preferred start date
              </Label>
              <Input
                id="date"
                type="date"
                value={form.preferableDate}
                onChange={(e) => set('preferableDate', e.target.value)}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t pt-5">
            <Button variant="outline" onClick={() => router.back()}>
              Cancel
            </Button>
            <Button onClick={submit} loading={submitting}>
              Post tuition
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
