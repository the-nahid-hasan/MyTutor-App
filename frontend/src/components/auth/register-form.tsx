'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, ImagePlus, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input, Label, FieldError } from '@/components/ui/form-controls';
import { Avatar, AvatarFallback } from '@/components/ui/data-display';
import { api, getErrorMessage } from '@/lib/api';
import type { Role } from '@/lib/types';
import { GoogleButton } from './google-button';
import { initials } from '@/lib/utils';

const registerSchema = z.object({
  name: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(50)
    .regex(/^[a-zA-Z\s]+$/, 'Name can only contain letters and spaces'),
  email: z.string().email('Enter a valid email'),
  password: z
    .string()
    .min(8, 'At least 8 characters')
    .regex(/[a-z]/, 'One lowercase letter required')
    .regex(/[A-Z]/, 'One uppercase letter required')
    .regex(/\d/, 'One number required')
    .regex(/[@$!%*?&]/, 'One special character (@$!%*?&) required'),
});

type RegisterValues = z.infer<typeof registerSchema>;

export function RegisterForm({ role }: { role: Extract<Role, 'STUDENT' | 'TEACHER'> }) {
  const [showPassword, setShowPassword] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({ resolver: zodResolver(registerSchema) });

  async function onSubmit(values: RegisterValues) {
    const formData = new FormData();
    formData.append('name', values.name);
    formData.append('email', values.email);
    formData.append('password', values.password);
    formData.append('role', role);
    if (fileRef.current?.files?.[0]) {
      formData.append('profileImage', fileRef.current.files[0]);
    }

    try {
      await api.post('/auth/signup', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Account created! Check your email for the verification code.');
      router.push(`/verify-email?email=${encodeURIComponent(values.email)}`);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Sign up failed'));
    }
  }

  const otherRole = role === 'STUDENT' ? 'teacher' : 'student';

  return (
    <div className="space-y-5">
      {/* Avatar upload */}
      <div className="flex items-center gap-4">
        <div className="relative">
          <Avatar className="h-16 w-16 border-2 border-dashed">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="Profile preview" className="h-full w-full object-cover" />
            ) : (
              <AvatarFallback name={role === 'STUDENT' ? 'Student' : 'Tutor'} />
            )}
          </Avatar>
          {preview && (
            <button
              type="button"
              aria-label="Remove photo"
              onClick={() => {
                setPreview(null);
                if (fileRef.current) fileRef.current.value = '';
              }}
              className="absolute -right-1.5 -top-1.5 rounded-full bg-destructive p-1 text-destructive-foreground shadow"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
        <div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileRef.current?.click()}
          >
            <ImagePlus className="h-4 w-4" /> {preview ? 'Change photo' : 'Upload photo'}
          </Button>
          <p className="mt-1.5 text-xs text-muted-foreground">Optional — JPG, PNG or WebP</p>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) setPreview(URL.createObjectURL(file));
          }}
        />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="space-y-2">
          <Label htmlFor="name">Full name</Label>
          <Input id="name" placeholder="Your name" autoComplete="name" {...register('name')} />
          <FieldError message={errors.name?.message} />
        </div>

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
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              autoComplete="new-password"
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
          <p className="text-xs text-muted-foreground">
            8+ characters with upper &amp; lowercase, a number and a special character
          </p>
        </div>

        <Button type="submit" className="w-full" loading={isSubmitting}>
          Create account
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
        Already have an account?{' '}
        <Link href={`/${role.toLowerCase()}/signin`} className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
      <p className="text-center text-xs text-muted-foreground">
        Want to join as a {otherRole}?{' '}
        <Link href={`/${otherRole}/signup`} className="font-medium text-primary hover:underline">
          Sign up as {otherRole}
        </Link>
      </p>
    </div>
  );
}
