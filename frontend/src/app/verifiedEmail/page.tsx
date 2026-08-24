'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { FullPageLoader } from '@/components/ui/loader';
import { useAuth } from '@/context/auth-provider';

function VerifiedEmailInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { refreshAuth } = useAuth();

  useEffect(() => {
    refreshAuth();
    const timer = setTimeout(() => {
      router.replace(params.get('next') || '/overview');
    }, 1800);
    return () => clearTimeout(timer);
  }, [router, params, refreshAuth]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-success/10 text-success">
        <CheckCircle2 className="h-8 w-8" />
      </div>
      <h1 className="font-display text-2xl font-bold">Email verified!</h1>
      <p className="text-sm text-muted-foreground">Taking you to your feed…</p>
    </div>
  );
}

export default function VerifiedEmailPage() {
  return (
    <Suspense fallback={<FullPageLoader />}>
      <VerifiedEmailInner />
    </Suspense>
  );
}
