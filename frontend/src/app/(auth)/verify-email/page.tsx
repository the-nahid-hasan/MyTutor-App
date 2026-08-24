'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { MailCheck, RefreshCw } from 'lucide-react';
import { AuthShell } from '@/components/auth/auth-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/form-controls';
import { api, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/auth-provider';
import type { User } from '@/lib/types';
import { FullPageLoader } from '@/components/ui/loader';

function VerifyEmailContent() {
  const params = useSearchParams();
  const email = params.get('email') ?? '';
  const userId = params.get('userId') ?? '';
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login, refreshAuth } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // Some email clients open the link directly; support ?otp= prefill
    const otp = params.get('otp');
    if (otp) setCode(otp);
  }, [params]);

  async function verify() {
    if (code.trim().length !== 4) {
      toast.error('Enter the 4-digit code from your email');
      return;
    }
    setSubmitting(true);
    try {
      await api.put('/auth/verify', {
        otpCode: code.trim(),
        ...(userId ? { userId } : {}),
      });
      const { data } = await api.get('/auth/me');
      login(data.user as User);
      await refreshAuth();
      toast.success('Email verified — you are signed in!');
      router.push('/overview');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Verification failed'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Verify your email"
      subtitle={
        <>
          We sent a 4-digit code to{' '}
          <span className="font-medium text-foreground">{email || 'your email'}</span>.
          Enter it below to activate your account.
        </>
      }
      backHref="/"
    >
      <div className="space-y-5">
        <div className="flex justify-center gap-3">
          {[0, 1, 2, 3].map((i) => (
            <input
              key={i}
              aria-label={`Digit ${i + 1}`}
              inputMode="numeric"
              maxLength={1}
              value={code[i] ?? ''}
              onChange={(e) => {
                const digit = e.target.value.replace(/\D/g, '').slice(-1);
                const next = code.split('');
                next[i] = digit;
                const joined = next.join('').slice(0, 4);
                setCode(joined);
                const sibling = (e.target as HTMLInputElement)
                  .parentElement?.querySelectorAll('input')[i + 1] as HTMLInputElement | undefined;
                if (digit && sibling) sibling.focus();
              }}
              className="h-14 w-12 rounded-lg border bg-card text-center font-display text-2xl font-bold shadow-sm outline-none focus:ring-2 focus:ring-ring"
            />
          ))}
        </div>

        <Button className="w-full" loading={submitting} onClick={verify}>
          <MailCheck className="h-4 w-4" /> Verify &amp; continue
        </Button>

        <p className="text-center text-xs text-muted-foreground">
          Didn&apos;t get the code? Check your spam folder, or{' '}
          <Link href="/student/signup" className="font-medium text-primary hover:underline">
            sign up again
          </Link>{' '}
          to request a new one.
        </p>
      </div>
    </AuthShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<FullPageLoader />}>
      <VerifyEmailContent />
    </Suspense>
  );
}
