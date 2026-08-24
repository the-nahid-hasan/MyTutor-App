'use client';

import { AuthShell } from '@/components/auth/auth-shell';
import { RegisterForm } from '@/components/auth/register-form';

export default function StudentSignUpPage() {
  return (
    <AuthShell
      title="Create your student account"
      subtitle="Find verified tutors for any subject, class and budget."
      backHref="/"
    >
      <RegisterForm role="STUDENT" />
    </AuthShell>
  );
}
