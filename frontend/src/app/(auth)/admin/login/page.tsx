'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { AuthShell } from '@/components/auth/auth-shell';
import { Button } from '@/components/ui/button';
import { Input, Label, FieldError } from '@/components/ui/form-controls';
import { api, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/auth-provider';
import type { User } from '@/lib/types';

const schema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

type Values = z.infer<typeof schema>;

export default function AdminLoginPage() {
  const [submitting, setSubmitting] = useState(false);
  const { login, refreshAuth } = useAuth();
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  async function onSubmit(values: Values) {
    setSubmitting(true);
    try {
      const { data: meData } = await api.post('/admin/login', values).then(async (res) => {
        const { data: me } = await api.get('/auth/me');
        return { data: me.user as User };
      });
      login(meData);
      await refreshAuth();
      toast.success('Admin signed in');
      router.push('/dashboard');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Admin login failed'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Admin console"
      subtitle="Restricted area — platform administrators only."
      backHref="/"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="space-y-2">
          <Label htmlFor="email">Admin email</Label>
          <Input
            id="email"
            type="email"
            placeholder="admin@mytutor.app"
            autoComplete="email"
            {...register('email')}
          />
          <FieldError message={errors.email?.message} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            placeholder="••••••••"
            autoComplete="current-password"
            {...register('password')}
          />
          <FieldError message={errors.password?.message} />
        </div>
        <Button type="submit" className="w-full" loading={submitting}>
          Sign in to dashboard
        </Button>
      </form>
    </AuthShell>
  );
}
