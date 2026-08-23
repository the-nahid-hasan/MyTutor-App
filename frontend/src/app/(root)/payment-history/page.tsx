'use client';

import { useEffect, useMemo, useState } from 'react';
import { Banknote, CheckCircle2, CreditCard, ReceiptText } from 'lucide-react';
import { toast } from 'sonner';
import {
  Badge,
  EmptyState,
  Skeleton,
  StatCard,
} from '@/components/ui/data-display';
import { Card, CardContent } from '@/components/ui/card';
import { api, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/auth-provider';
import type { Payment } from '@/lib/types';
import { formatDate } from '@/lib/utils';

function statusBadge(status: string) {
  if (status === 'COMPLETED') return <Badge variant="success">Completed</Badge>;
  if (status === 'PENDING') return <Badge variant="warning">Pending</Badge>;
  if (status === 'FAILED') return <Badge variant="destructive">Failed</Badge>;
  return <Badge variant="destructive">Cancelled</Badge>;
}

export default function PaymentHistoryPage() {
  const { user } = useAuth();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    api
      .get(`/payment/history/${user.id}`, { params: { role: user.role } })
      .then(({ data }) => setPayments(data.data ?? []))
      .catch((error) => toast.error(getErrorMessage(error, 'Could not load payments')))
      .finally(() => setLoading(false));
  }, [user]);

  const stats = useMemo(() => {
    const completed = payments.filter((p) => p.status === 'COMPLETED');
    const total = completed.reduce((sum, p) => sum + p.amount, 0);
    return { count: payments.length, completed: completed.length, total };
  }, [payments]);

  return (
    <div className="container max-w-5xl py-8 md:py-10">
      <div className="mb-8">
        <h1 className="font-display text-2xl font-bold tracking-tight md:text-3xl">
          Payment history
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          All tuition payments {user?.role === 'TEACHER' ? 'received' : 'made'} on
          your account.
        </p>
      </div>

      {loading ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </div>
          <Skeleton className="h-40" />
        </div>
      ) : payments.length === 0 ? (
        <EmptyState
          icon={<CreditCard />}
          title="No payments yet"
          description="Payments appear here once a tuition is booked through the platform."
        />
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <StatCard label="Total payments" value={stats.count} icon={<ReceiptText />} />
            <StatCard
              label="Completed"
              value={stats.completed}
              icon={<CheckCircle2 />}
            />
            <StatCard
              label={user?.role === 'TEACHER' ? 'Total earned' : 'Total spent'}
              value={`৳${stats.total.toLocaleString()}`}
              icon={<Banknote />}
            />
          </div>

          <div className="grid animate-fade-in gap-4 sm:grid-cols-2">
            {payments.map((payment) => {
              const counterparty =
                user?.role === 'TEACHER' ? payment.User : payment.Teacher;
              return (
                <Card key={payment.id}>
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-display text-xl font-bold">
                          ৳{payment.amount.toLocaleString()}
                        </p>
                        <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                          #{payment.transactionId.slice(0, 18)}…
                        </p>
                      </div>
                      {statusBadge(payment.status)}
                    </div>

                    <div className="mt-4 space-y-1.5 border-t pt-4 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          {payment.Post ? payment.Post.subject : 'Tuition'}
                        </span>
                        {payment.Post && (
                          <Badge variant="secondary">{payment.Post.Class}</Badge>
                        )}
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          {user?.role === 'TEACHER' ? 'From' : 'Tutor'}
                        </span>
                        <span className="font-medium">
                          {counterparty?.name ?? '—'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Date</span>
                        <span className="font-medium">
                          {formatDate(payment.createdAt)}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
