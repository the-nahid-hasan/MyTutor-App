'use client';

import { ThemeProvider } from 'next-themes';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { Toaster } from 'sonner';
import type { ReactNode } from 'react';
import { CommandPalette } from '@/components/layout/command-palette';
import { AuthProvider } from './auth-provider';

export function Providers({ children }: { children: ReactNode }) {
  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  let content = <>{children}</>;
  if (googleClientId) {
    content = (
      <GoogleOAuthProvider clientId={googleClientId}>{content}</GoogleOAuthProvider>
    );
  }

  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
      <AuthProvider>
        {content}
        {/* Global so ⌘K works on the landing page too; renders nothing when
            nobody is signed in. */}
        <CommandPalette />
        <Toaster
          position="top-right"
          richColors
          closeButton
          toastOptions={{ style: { borderRadius: '0.75rem' } }}
        />
      </AuthProvider>
    </ThemeProvider>
  );
}
