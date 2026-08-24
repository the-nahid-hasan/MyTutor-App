'use client';

import type { ReactNode } from 'react';
import { AuthGuard } from '@/components/guards/auth-guard';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { MobileNav } from '@/components/layout/mobile-nav';

export default function RootGroupLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard requireActive>
      {/* pb-16 keeps the fixed mobile tab bar from covering the footer */}
      <div className="flex min-h-screen flex-col pb-16 md:pb-0">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
        <MobileNav />
      </div>
    </AuthGuard>
  );
}
