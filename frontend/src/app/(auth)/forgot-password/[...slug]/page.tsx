'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { toast } from 'sonner';
import { AuthShell } from '@/components/auth/auth-shell';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/form-controls';
import { api, getErrorMessage } from '@/lib/api';

/**
 * Handles two shapes under /forgot-password:
 *   /forgot-password/<role>            → request a reset email (role = student|teacher)
 *   /forgot-password/<token>/<userId>  → the reset form opened from the email link
 */
export default function ForgotPasswordPage() {
  const { slug } = useParams<{ slug: string[] }>();
  const parts = Array.isArray(slug) ? slug : [slug];

  if (parts.length >= 2) {
    return <ResetForm resetToken={parts[0]} userId={parts[1]} />;
  }
  return <RequestForm role={(parts[0] || 'student').toLowerCase()} />;
}

function RequestForm({ role }: { role: string }) {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit() {
    if (!email) {
      toast.error('Enter your email address');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/auth/forgot-password', {
        email,
        role: role.toUpperCase(),
      });
      setSent(true);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not send reset email'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter your account email and we will send you a reset link."
      backHref={`/${role}/signin`}
    >
      {sent ? (
        <div className="rounded-xl border bg-accent/50 p-5 text-sm leading-relaxed">
          <p className="font-medium">Check your inbox 📬</p>
          <p className="mt-1 text-muted-foreground">
            If an account exists for <span className="font-medium">{email}</span>,
            a reset link is on its way.
          </p>
          <Button variant="outline" className="mt-4 w-full" asChild>
            <Link href={`/${role}/signin`}>Back to sign in</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
            />
          </div>
          <Button className="w-full" loading={submitting} onClick={submit}>
            Send reset link
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Remembered it?{' '}
            <Link href={`/${role}/signin`} className="font-medium text-primary hover:underline">
              Back to sign in
            </Link>
          </p>
        </div>
      )}
    </AuthShell>
  );
}

function ResetForm({ resetToken, userId }: { resetToken: string; userId: string }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    if (password.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    if (password !== confirm) {
      toast.error('Passwords do not match');
      return;
    }
    setSubmitting(true);
    try {
      await api.post(`/auth/reset-password/${resetToken}/${userId}`, { password });
      toast.success('Password reset! Sign in with your new password.');
      window.location.href = '/student/signin';
    } catch (error) {
      toast.error(getErrorMessage(error, 'Reset failed — the link may have expired'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Your reset link is valid for one use."
      backHref="/student/signin"
    >
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="password">New password</Label>
          <Input
            id="password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm">Confirm password</Label>
          <Input
            id="confirm"
            type="password"
            placeholder="••••••••"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
          />
        </div>
        <Button className="w-full" loading={submitting} onClick={submit}>
          Reset password
        </Button>
      </div>
    </AuthShell>
  );
}
