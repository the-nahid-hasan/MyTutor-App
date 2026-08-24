'use client';

import { AuthShell } from '@/components/auth/auth-shell';
import { LoginForm } from '@/components/auth/login-form';

export default function TeacherSignInPage() {
  return (
    <AuthShell
      title="Welcome back, tutor"
      subtitle="Sign in to see requests, chats and your schedule."
      backHref="/"
    >
      <LoginForm role="TEACHER" />
    </AuthShell>
  );
}
