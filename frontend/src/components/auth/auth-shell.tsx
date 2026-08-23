'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft, GraduationCap, ShieldCheck, Sparkles, Star } from 'lucide-react';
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
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-primary via-purple-700 to-indigo-700 p-10 text-white lg:flex">
        <div className="bg-grid absolute inset-0 opacity-20" />
        <div className="absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-white/10 blur-3xl" />

        <Link href="/" className="relative flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
            <GraduationCap className="h-5 w-5" />
          </span>
          <span className="font-display text-lg font-bold">
            My<span className="text-white/80">Tutor</span>
          </span>
        </Link>

        <div className="relative max-w-md">
          <h2 className="font-display text-3xl font-bold leading-tight">
            Where students and great tutors find each other.
          </h2>
          <ul className="mt-8 space-y-5">
            {[
              { icon: Sparkles, text: 'Verified tutors with honest reviews' },
              { icon: ShieldCheck, text: 'Secure in-app payments via SSLCommerz' },
              { icon: Star, text: 'Free to join for students and tutors' },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-white/90">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15">
                  <Icon className="h-4 w-4" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-sm text-white/60">
          © {new Date().getFullYear()} MyTutor
        </p>
      </div>

      {/* Form panel */}
      <div className="flex flex-col bg-background px-5 py-8 sm:px-10">
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <Logo />
          </div>
          {backHref && (
            <Link
              href={backHref}
              className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </Link>
          )}
        </div>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="font-display text-2xl font-bold tracking-tight">{title}</h1>
          {subtitle && (
            <div className="mt-2 text-sm text-muted-foreground">{subtitle}</div>
          )}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-6 text-center text-sm text-muted-foreground">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
