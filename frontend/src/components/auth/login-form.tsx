'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input, Label, FieldError } from '@/components/ui/form-controls';
import { api, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/auth-provider';
import { postLoginPath } from '@/lib/utils';
import type { Role, User } from '@/lib/types';
import { GoogleButton } from './google-button';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

type LoginValues = z.infer<typeof loginSchema>;

export function LoginForm({ role }: { role: Extract<Role, 'STUDENT' | 'TEACHER'> }) {
  const [showPassword, setShowPassword] = useState(false);
  const { login, refreshAuth } = useAuth();
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

  const otherRole = role === 'STUDENT' ? 'teacher' : 'student';

  async function onSubmit(values: LoginValues) {
    try {
      const { data } = await api.post('/auth/login', { ...values, role });
      login(data.user as User);
      await refreshAuth();
      toast.success(`Welcome back, ${data.user.name.split(' ')[0]}!`);
      router.push(postLoginPath(data.user.role));
    } catch (error: any) {
      const message = getErrorMessage(error, 'Login failed');
      // New accounts must verify their email first — guide them there.
      if (error?.response?.data?.errorCode === 1009) {
        toast.error(message);
        router.push(
          `/verify-email?userId=&email=${encodeURIComponent(values.email)}`,
        );
        return;
      }
      toast.error(message);
    }
  }

  return (
    <div className="space-y-5">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            {...register('email')}
          />
          <FieldError message={errors.email?.message} />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link
              href={`/forgot-password/${role.toLowerCase()}`}
              className="text-xs font-medium text-primary hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              autoComplete="current-password"
              className="pr-10"
              {...register('password')}
            />
            <button
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              onClick={() => setShowPassword((v) => !v)}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <FieldError message={errors.password?.message} />
        </div>

        <Button type="submit" className="w-full" loading={isSubmitting}>
          Sign in
        </Button>
      </form>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-background px-2 text-muted-foreground">or</span>
        </div>
      </div>

      <GoogleButton role={role} />

      <p className="text-center text-sm text-muted-foreground">
        New to MyTutor?{' '}
        <Link href={`/${otherRole}/signup`} className="font-medium text-primary hover:underline">
          Create an account
        </Link>
      </p>
      <p className="text-center text-xs text-muted-foreground">
        Are you a {otherRole}?{' '}
        <Link href={`/${otherRole}/signin`} className="font-medium text-primary hover:underline">
          Sign in as {otherRole}
        </Link>
      </p>
    </div>
  );
}
