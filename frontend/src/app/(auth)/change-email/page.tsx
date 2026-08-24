'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { AuthShell } from '@/components/auth/auth-shell';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/form-controls';
import { api, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/auth-provider';

export default function ChangeEmailPage() {
  const { user, updateUser } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  async function submit() {
    if (!email || !password) {
      toast.error('Enter the new email and your password');
      return;
    }
    setSubmitting(true);
    try {
      await api.post(`/profile/change-email/${user!.id}`, { email, password });
      updateUser({ email });
      toast.success('Email updated');
      router.push('/home');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not update email'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Change email"
      subtitle="We will keep using this address for notifications."
      backHref="/home"
    >
      <div className="space-y-4">
        <div className="space-y-2">
          <Label>Current email</Label>
          <Input value={user?.email ?? ''} disabled />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">New email</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Confirm with password</Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
          />
        </div>
        <Button className="w-full" loading={submitting} onClick={submit}>
          Update email
        </Button>
      </div>
    </AuthShell>
  );
}
