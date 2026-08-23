import type { Metadata } from 'next';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import { Providers } from '@/context/providers';
import './globals.css';

const fontSans = Inter({ subsets: ['latin'], variable: '--font-sans' });
const fontDisplay = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-display',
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
      <body className={`${fontSans.variable} ${fontDisplay.variable} font-sans`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
