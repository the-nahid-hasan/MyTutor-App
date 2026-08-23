'use client';

import { useEffect, useState } from 'react';
import { Send, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { AdminShell } from '@/components/admin/admin-shell';
import { Card, CardContent } from '@/components/ui/card';
import { Badge, EmptyState, Skeleton } from '@/components/ui/data-display';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/overlays';
import { Button } from '@/components/ui/button';
import { api, getErrorMessage } from '@/lib/api';
import type { EmailVerification } from '@/lib/types';
import { formatDate } from '@/lib/utils';

export default function AdminEmailVerificationPage() {
  const [records, setRecords] = useState<EmailVerification[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<EmailVerification | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get('/dashboard/email-verifications');
      setRecords(data);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load verifications'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function resend(record: EmailVerification) {
    try {
      await api.put(`/dashboard/email-verifications/${record.id}/resend`);
      toast.success(`Code re-sent to ${record.User?.email}`);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Resend failed'));
    }
  }

  async function remove() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await api.delete(`/dashboard/email-verifications/${deleteTarget.id}`);
      toast.success('Verification deleted');
      setDeleteTarget(null);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Delete failed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell
      title="Email verifications"
      description="Pending account verification requests"
    >
      <Card>
        <CardContent className="p-6">
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-14" />
              ))}
            </div>
          ) : records.length === 0 ? (
            <EmptyState
              title="No pending verifications"
              description="Every account is verified. Nice work!"
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>Requested</TableHead>
                  <TableHead className="w-28" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell>
                      <p className="text-sm font-semibold">{record.User?.name}</p>
                      <p className="text-xs text-muted-foreground">{record.User?.email}</p>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{record.User?.role}</Badge>
                    </TableCell>
                    <TableCell>
                      <code className="rounded bg-secondary px-2 py-1 font-mono text-sm tracking-widest">
                        {record.token}
                      </code>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(record.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => resend(record)}
                        >
                          <Send className="h-3.5 w-3.5" /> Resend
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label="Delete verification"
                          className="text-destructive"
                          onClick={() => setDeleteTarget(record)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete this verification?</DialogTitle>
            <DialogDescription>
              The user will need to contact support to verify their account.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={remove} loading={busy}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
