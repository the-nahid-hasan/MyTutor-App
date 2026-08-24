import Link from 'next/link';
import { GraduationCap, Mail } from 'lucide-react';
import { Logo } from './navbar';

const columns = [
  {
    title: 'Platform',
    links: [
      { label: 'Overview', href: '/overview' },
      { label: 'Tuition feed', href: '/home' },
      { label: 'Find tutors', href: '/tutors' },
      { label: 'Saved tuitions', href: '/saved' },
      { label: 'Messages', href: '/chats' },
    ],
  },
  {
    title: 'Account',
    links: [
      { label: 'Student sign in', href: '/student/signin' },
      { label: 'Tutor sign in', href: '/teacher/signin' },
      { label: 'Create account', href: '/student/signup' },
      { label: 'Post a tuition', href: '/create-post' },
      { label: 'Payment history', href: '/payment-history' },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t bg-card">
      <div className="container grid gap-8 py-10 md:grid-cols-[1.5fr_1fr_1fr_1.2fr]">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-xs text-[13px] leading-relaxed text-muted-foreground">
            Connecting students with trusted tutors across Bangladesh — post
            requests, chat instantly, meet online and pay securely.
          </p>
          <a
            href="mailto:hello@mytutor.app"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <Mail className="h-3.5 w-3.5" /> hello@mytutor.app
          </a>
        </div>

        {columns.map((column) => (
          <div key={column.title}>
            <h3 className="label-micro mb-3">{column.title}</h3>
            <ul className="space-y-2">
              {column.links.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-[13px] text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div>
          <h3 className="label-micro mb-3">For tutors</h3>
          <p className="mb-3 text-[13px] leading-relaxed text-muted-foreground">
            Join educators earning by teaching what they love.
          </p>
          <Link
            href="/teacher/signup"
            className="inline-flex items-center gap-2 rounded-md bg-primary px-3.5 py-2 text-[13px] font-medium text-primary-foreground shadow-soft transition-colors hover:bg-primary/90"
          >
            <GraduationCap className="h-4 w-4" />
            Become a tutor
          </Link>
        </div>
      </div>

      <div className="border-t py-4">
        <p className="container text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} MyTutor. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
