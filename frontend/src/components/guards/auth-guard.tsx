'use client';

import { useEffect, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-provider';
import type { Role } from '@/lib/types';
import { FullPageLoader } from '@/components/ui/loader';

interface AuthGuardProps {
  children: ReactNode;
  /** Require the user to be logged in (default true). */
  requireAuth?: boolean;
  /** Restrict to specific roles. */
  roles?: Role[];
  /** Require an active (non-blocked) account. */
  requireActive?: boolean;
  /** Require a verified email. */
  requireVerified?: boolean;
  /** Invert: only unauthenticated users may view (e.g. login pages). */
  publicOnly?: boolean;
}

export function AuthGuard({
  children,
  requireAuth = true,
  roles,
  requireActive = false,
  requireVerified = false,
  publicOnly = false,
}: AuthGuardProps) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loading) return;

    if (publicOnly && user) {
      router.replace(user.role === 'ADMIN' ? '/dashboard' : '/overview');
      return;
    }
    if (!requireAuth && !roles) return;
    if (!user) {
      const target = pathname.startsWith('/admin') ? '/admin/login' : '/student/signin';
      router.replace(target);
      return;
    }
    if (requireActive && user.status && user.status !== 'active') {
      router.replace('/account-blocked');
      return;
    }
    if (requireVerified && !user.verified) {
      router.replace('/verify-email');
      return;
    }
    if (roles && roles.length > 0 && !roles.includes(user.role)) {
      router.replace('/unauthorized');
    }
  }, [user, loading, router, pathname, requireAuth, roles, requireActive, requireVerified, publicOnly]);

  if (loading) return <FullPageLoader />;
  if (publicOnly && user) return <FullPageLoader />;
  if (requireAuth && !user) return <FullPageLoader />;
  if (requireActive && user?.status && user.status !== 'active') return <FullPageLoader />;
  if (requireVerified && !user?.verified) return <FullPageLoader />;
  if (roles && roles.length > 0 && user && !roles.includes(user.role)) {
    return <FullPageLoader />;
  }

  return <>{children}</>;
}
