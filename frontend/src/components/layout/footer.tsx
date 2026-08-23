import Link from 'next/link';
import { Facebook, Github, GraduationCap, Mail, Twitter } from 'lucide-react';
import { Logo } from './navbar';

const columns = [
  {
    title: 'Platform',
    links: [
      { label: 'Tuition feed', href: '/home' },
      { label: 'Find tutors', href: '/tutors' },
      { label: 'Post a tuition', href: '/create-post' },
      { label: 'Chats', href: '/chats' },
    ],
  },
  {
    title: 'Account',
    links: [
      { label: 'Student sign in', href: '/student/signin' },
      { label: 'Tutor sign in', href: '/teacher/signin' },
      { label: 'Create account', href: '/student/signup' },
      { label: 'Payment history', href: '/payment-history' },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t bg-card">
      <div className="container grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
            Connecting students with trusted tutors across Bangladesh — post
            requests, chat instantly, meet online and pay securely.
          </p>
          <div className="flex gap-3 text-muted-foreground">
            <a href="#" aria-label="Facebook" className="rounded-lg p-2 transition-colors hover:bg-secondary hover:text-foreground">
              <Facebook className="h-4 w-4" />
            </a>
            <a href="#" aria-label="Twitter" className="rounded-lg p-2 transition-colors hover:bg-secondary hover:text-foreground">
              <Twitter className="h-4 w-4" />
            </a>
            <a href="mailto:hello@mytutor.app" aria-label="Email" className="rounded-lg p-2 transition-colors hover:bg-secondary hover:text-foreground">
              <Mail className="h-4 w-4" />
            </a>
          </div>
        </div>

        {columns.map((column) => (
          <div key={column.title}>
            <h3 className="mb-4 text-sm font-semibold">{column.title}</h3>
            <ul className="space-y-2.5">
              {column.links.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div>
          <h3 className="mb-4 text-sm font-semibold">Are you a tutor?</h3>
          <p className="mb-4 text-sm text-muted-foreground">
            Join thousands of educators earning by teaching what they love.
          </p>
          <Link
            href="/teacher/signup"
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-primary to-indigo-500 px-4 py-2 text-sm font-medium text-white shadow-soft transition-opacity hover:opacity-90"
          >
            <GraduationCap className="h-4 w-4" />
            Become a tutor
          </Link>
        </div>
      </div>

      <div className="border-t py-5">
        <p className="container text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} MyTutor. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
