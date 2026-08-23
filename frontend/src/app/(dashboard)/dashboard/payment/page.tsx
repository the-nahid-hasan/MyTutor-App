'use client';

import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock3, ReceiptText, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { AdminShell } from '@/components/admin/admin-shell';
import { Card, CardContent } from '@/components/ui/card';
import { Badge, EmptyState, Skeleton, StatCard } from '@/components/ui/data-display';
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/overlays';
import { MoreHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { api, getErrorMessage } from '@/lib/api';
import type { Payment, Post, User } from '@/lib/types';
import { formatDate } from '@/lib/utils';

interface AdminPayment extends Omit<Payment, 'User' | 'Teacher' | 'Post'> {
  User: Pick<User, 'id' | 'name' | 'email'>;
  Teacher: Pick<User, 'id' | 'name' | 'email'>;
  Post: Pick<Post, 'id' | 'subject' | 'Class' | 'medium'> | null;
}

const STATUSES = ['PENDING', 'COMPLETED', 'FAILED', 'CANCELLED'] as const;

function statusBadge(status: string) {
  if (status === 'COMPLETED') return <Badge variant="success">Completed</Badge>;
  if (status === 'PENDING') return <Badge variant="warning">Pending</Badge>;
  if (status === 'FAILED') return <Badge variant="destructive">Failed</Badge>;
  return <Badge variant="destructive">Cancelled</Badge>;
}

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<AdminPayment | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get('/dashboard/payments');
      setPayments(data);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load payments'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const stats = useMemo(() => {
    const completed = payments.filter((p) => p.status === 'COMPLETED');
    const pending = payments.filter((p) => p.status === 'PENDING');
    const revenue = completed.reduce((sum, p) => sum + p.amount, 0);
    return { total: payments.length, completed: completed.length, pending: pending.length, revenue };
  }, [payments]);

  async function setStatus(payment: AdminPayment, status: string) {
    try {
      await api.put(`/dashboard/payments/${payment.id}`, { status });
      toast.success(`Marked as ${status.toLowerCase()}`);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Update failed'));
    }
  }

  async function remove() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await api.delete(`/dashboard/payments/${deleteTarget.id}`);
      toast.success('Payment record deleted');
      setDeleteTarget(null);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Delete failed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell title="Payments" description="All transactions on the platform">
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total" value={stats.total} icon={<ReceiptText />} />
        <StatCard label="Completed" value={stats.completed} icon={<CheckCircle2 />} />
        <StatCard label="Pending" value={stats.pending} icon={<Clock3 />} />
        <StatCard label="Revenue" value={`৳${stats.revenue.toLocaleString()}`} />
      </div>

      <Card>
        <CardContent className="p-6">
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-14" />
              ))}
            </div>
          ) : payments.length === 0 ? (
            <EmptyState title="No payments" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Transaction</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Tutor</TableHead>
                  <TableHead>Post</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell>
                      <p className="font-mono text-xs">{payment.transactionId.slice(0, 14)}…</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(payment.createdAt)}
                      </p>
                    </TableCell>
                    <TableCell className="text-sm">{payment.User?.name}</TableCell>
                    <TableCell className="text-sm">{payment.Teacher?.name}</TableCell>
                    <TableCell>
                      {payment.Post ? (
                        <Badge variant="secondary">{payment.Post.subject}</Badge>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell className="font-semibold">৳{payment.amount.toLocaleString()}</TableCell>
                    <TableCell>{statusBadge(payment.status)}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            aria-label="Row actions"
                            className="rounded-md p-2 hover:bg-secondary"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {STATUSES.filter((s) => s !== payment.status).map((status) => (
                            <DropdownMenuItem key={status} onClick={() => setStatus(payment, status)}>
                              Mark as {status.toLowerCase()}
                            </DropdownMenuItem>
                          ))}
                          <DropdownMenuItem destructive onClick={() => setDeleteTarget(payment)}>
                            <Trash2 /> Delete record
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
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
            <DialogTitle>Delete this payment record?</DialogTitle>
            <DialogDescription>
              Removes the transaction from the platform. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={remove} loading={busy}>
              Delete record
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
