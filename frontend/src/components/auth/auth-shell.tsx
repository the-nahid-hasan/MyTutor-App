'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  GraduationCap,
  ShieldCheck,
  Star,
  TrendingUp,
} from 'lucide-react';
import { Logo } from '@/components/layout/navbar';

interface AuthShellProps {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  backHref?: string;
}

export function AuthShell({ title, subtitle, children, footer, backHref }: AuthShellProps) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_480px]">
      {/* Brand panel — deep corporate navy */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[hsl(222,47%,11%)] p-10 text-slate-100 lg:flex">
        <div className="bg-grid absolute inset-0 opacity-[0.15]" />

        <Link href="/" className="relative flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary">
            <GraduationCap className="h-[18px] w-[18px]" />
          </span>
          <span className="font-display text-[17px] font-bold tracking-tight">
            My<span className="text-sky-400">Tutor</span>
          </span>
        </Link>

        <div className="relative max-w-md">
          <h2 className="font-display text-3xl font-bold leading-tight tracking-tight">
            Where students and great tutors find each other.
          </h2>
          <ul className="mt-8 space-y-4">
            {[
              { icon: Star, text: 'Verified tutors with accountable reviews' },
              { icon: ShieldCheck, text: 'Secure in-app payments via SSLCommerz' },
              { icon: TrendingUp, text: 'Free to join for students and tutors' },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-[15px] text-slate-300">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white/10">
                  <Icon className="h-4 w-4" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative grid grid-cols-3 divide-x divide-white/10 text-center">
          {[
            { label: 'Subjects', value: '16+' },
            { label: 'Classes', value: '1–12' },
            { label: 'Success', value: '98%' },
          ].map((item) => (
            <div key={item.label} className="px-2 py-3">
              <p className="font-display text-xl font-bold">{item.value}</p>
              <p className="text-xs text-slate-400">{item.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Form panel */}
      <div className="flex flex-col border-l bg-background px-5 py-8 sm:px-10">
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <Logo />
          </div>
          {backHref && (
            <Link
              href={backHref}
              className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </Link>
          )}
        </div>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="font-display text-xl font-bold tracking-tight">{title}</h1>
          {subtitle && (
            <div className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
              {subtitle}
            </div>
          )}
          <div className="mt-7">{children}</div>
          {footer && (
            <div className="mt-6 text-center text-[13px] text-muted-foreground">{footer}</div>
          )}
        </div>
      </div>
    </div>
  );
}
