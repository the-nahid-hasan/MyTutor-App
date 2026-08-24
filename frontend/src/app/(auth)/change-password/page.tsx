'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { AuthShell } from '@/components/auth/auth-shell';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/form-controls';
import { api, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/auth-provider';

export default function ChangePasswordPage() {
  const { user } = useAuth();
  const [currentPassword, setCurrent] = useState('');
  const [newPassword, setNew] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  async function submit() {
    if (!currentPassword || !newPassword) {
      toast.error('Fill in both password fields');
      return;
    }
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters');
      return;
    }
    setSubmitting(true);
    try {
      await api.post(`/profile/change-password/${user!.id}`, {
        currentPassword,
        newPassword,
      });
      toast.success('Password updated');
      router.push('/home');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not update password'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Change password"
      subtitle="Use a strong password you don't use anywhere else."
      backHref="/home"
    >
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="current">Current password</Label>
          <Input
            id="current"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrent(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="new">New password</Label>
          <Input
            id="new"
            type="password"
            value={newPassword}
            onChange={(e) => setNew(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
          />
        </div>
        <Button className="w-full" loading={submitting} onClick={submit}>
          Update password
        </Button>
      </div>
    </AuthShell>
  );
}
