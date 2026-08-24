'use client';

import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Banknote,
  CalendarDays,
  FileText,
  MailWarning,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { AdminShell } from '@/components/admin/admin-shell';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton, StatCard } from '@/components/ui/data-display';
import { api, getErrorMessage } from '@/lib/api';

interface Counts {
  users: number;
  posts: number;
  ratings: number;
  meetings: number;
  payments: number;
  chats: number;
}

interface Overview {
  totalUsers: number;
  activeUsers: number;
  blockedUsers: number;
  totalTeachers: number;
  totalStudents: number;
  totalPosts: number;
  bookedPosts: number;
  totalMeetings: number;
  totalPayments: number;
  completedPayments: number;
  pendingVerifications: number;
  totalRevenue: number;
}

interface MonthlyPoint {
  month: string;
  users: number;
  posts: number;
  meetings: number;
  payments: number;
}

/**
 * Chart styling driven off the theme tokens instead of fixed hex values, so the
 * charts follow the palette and stay readable in dark mode. Recharts writes
 * these straight into SVG presentation attributes and inline styles, both of
 * which resolve `var()` at computed-value time.
 */
const CHART = {
  primary: 'hsl(var(--primary))',
  accent: 'hsl(var(--chart-2))',
  tick: { fontSize: 12, fill: 'hsl(var(--muted-foreground))' },
  tooltip: {
    borderRadius: 'var(--radius)',
    border: '1px solid hsl(var(--border))',
    background: 'hsl(var(--popover))',
    color: 'hsl(var(--popover-foreground))',
    boxShadow: '0 8px 24px -8px hsl(222 47% 11% / 0.18)',
    fontSize: 13,
  },
  tooltipItem: { color: 'hsl(var(--popover-foreground))' },
} as const;

export default function AdminDashboardPage() {
  const [counts, setCounts] = useState<Counts | null>(null);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [monthly, setMonthly] = useState<MonthlyPoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/dashboard'),
      api.get('/dashboard/analytics'),
    ])
      .then(([countsRes, analyticsRes]) => {
        setCounts(countsRes.data);
        setOverview(analyticsRes.data?.overview ?? null);
        setMonthly(analyticsRes.data?.monthly ?? []);
      })
      .catch((error) => toast.error(getErrorMessage(error, 'Could not load dashboard')))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AdminShell
      title="Overview"
      description="Platform activity at a glance"
    >
      {loading ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-28" />
            ))}
          </div>
          <Skeleton className="mt-6 h-80" />
        </>
      ) : (
        <>
          <div className="grid animate-fade-in gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              label="Total users"
              value={overview?.totalUsers ?? counts?.users ?? 0}
              hint={`${overview?.totalTeachers ?? 0} tutors · ${overview?.totalStudents ?? 0} students`}
              icon={<Users />}
            />
            <StatCard
              label="Total posts"
              value={overview?.totalPosts ?? counts?.posts ?? 0}
              hint={`${overview?.bookedPosts ?? 0} booked`}
              icon={<FileText />}
            />
            <StatCard
              label="Meetings"
              value={overview?.totalMeetings ?? counts?.meetings ?? 0}
              icon={<CalendarDays />}
            />
            <StatCard
              label="Payments"
              value={overview?.totalPayments ?? counts?.payments ?? 0}
              hint={`${overview?.completedPayments ?? 0} completed`}
              icon={<Banknote />}
            />
            <StatCard
              label="Revenue (completed)"
              value={`৳${(overview?.totalRevenue ?? 0).toLocaleString()}`}
              icon={<Banknote />}
            />
            <StatCard
              label="Pending verifications"
              value={overview?.pendingVerifications ?? 0}
              icon={<MailWarning />}
            />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Growth — users &amp; posts</CardTitle>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthly} margin={{ left: -18, right: 8, top: 8 }}>
                    <defs>
                      <linearGradient id="usersFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={CHART.primary} stopOpacity={0.35} />
                        <stop offset="100%" stopColor={CHART.primary} stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="postsFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={CHART.accent} stopOpacity={0.35} />
                        <stop offset="100%" stopColor={CHART.accent} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="month" tick={CHART.tick} />
                    <YAxis tick={CHART.tick} allowDecimals={false} />
                    <Tooltip contentStyle={CHART.tooltip} itemStyle={CHART.tooltipItem} />
                    <Area type="monotone" dataKey="users" stroke={CHART.primary} fill="url(#usersFill)" strokeWidth={2} />
                    <Area type="monotone" dataKey="posts" stroke={CHART.accent} fill="url(#postsFill)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Monthly payments</CardTitle>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthly} margin={{ left: -18, right: 8, top: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="month" tick={CHART.tick} />
                    <YAxis tick={CHART.tick} allowDecimals={false} />
                    <Tooltip
                      contentStyle={CHART.tooltip}
                      itemStyle={CHART.tooltipItem}
                      cursor={{ fill: 'hsl(var(--muted) / 0.6)' }}
                    />
                    <Bar dataKey="payments" fill={CHART.primary} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </AdminShell>
  );
}
