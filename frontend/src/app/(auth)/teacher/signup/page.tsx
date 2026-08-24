'use client';

import { AuthShell } from '@/components/auth/auth-shell';
import { RegisterForm } from '@/components/auth/register-form';

export default function TeacherSignUpPage() {
  return (
    <AuthShell
      title="Join as a tutor"
      subtitle="Receive tuition requests and teach on your own schedule."
      backHref="/"
    >
      <RegisterForm role="TEACHER" />
    </AuthShell>
  );
}
