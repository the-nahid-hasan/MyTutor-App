'use client';

import { AuthShell } from '@/components/auth/auth-shell';
import { LoginForm } from '@/components/auth/login-form';

export default function StudentSignInPage() {
  return (
    <AuthShell
      title="Welcome back, student"
      subtitle="Sign in to browse tuitions and manage your learning."
      backHref="/"
    >
      <LoginForm role="STUDENT" />
    </AuthShell>
  );
}
