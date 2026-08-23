'use client';

import type { ReactNode } from 'react';
import { AuthGuard } from '@/components/guards/auth-guard';

export default function DashboardGroupLayout({ children }: { children: ReactNode }) {
  return <AuthGuard roles={['ADMIN']}>{children}</AuthGuard>;
}
