import type { Metadata } from 'next';
import { IBM_Plex_Sans, IBM_Plex_Mono } from 'next/font/google';
import { Providers } from '@/context/providers';
import './globals.css';

const fontSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-sans',
});
const fontDisplay = fontSans;
const fontMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: {
    default: 'MyTutor — Find Your Perfect Tutor',
    template: '%s · MyTutor',
  },
  description:
    'MyTutor connects students with verified tutors across Bangladesh. Post tuition requests, chat, schedule meetings and pay securely.',
  keywords: ['tutor', 'tuition', 'Bangladesh', 'education', 'online tutoring'],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${fontSans.variable} ${fontMono.variable} font-sans`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
