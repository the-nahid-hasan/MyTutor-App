'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen,
  CalendarDays,
  GraduationCap,
  LayoutDashboard,
  MessageSquare,
} from 'lucide-react';
import { useAuth } from '@/context/auth-provider';
import { useUnreadMessages } from '@/hooks/use-unread-messages';
import { cn } from '@/lib/utils';

const tabs = [
  { href: '/overview', label: 'Overview', icon: LayoutDashboard },
  { href: '/home', label: 'Feed', icon: BookOpen },
  { href: '/tutors', label: 'Tutors', icon: GraduationCap },
  { href: '/meeting', label: 'Sessions', icon: CalendarDays },
  { href: '/chats', label: 'Chats', icon: MessageSquare },
];

/**
 * Thumb-reachable bottom navigation for small screens. The `(root)` layout
 * pads `main` by `pb-16` so this never covers page content.
 */
export function MobileNav() {
  const { user } = useAuth();
  const pathname = usePathname();
  const { count } = useUnreadMessages(user?.id);

  if (!user) return null;

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 backdrop-blur-md md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      aria-label="Primary"
    >
      <ul className="grid grid-cols-5">
        {tabs.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex flex-col items-center gap-1 px-1 py-2.5 text-[10px] font-medium transition-colors',
                  active ? 'text-primary' : 'text-muted-foreground',
                )}
              >
                <span className="relative">
                  <Icon className="h-5 w-5" />
                  {href === '/chats' && count > 0 && (
                    <span className="absolute -right-1.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[9px] font-bold text-destructive-foreground">
                      {count}
                    </span>
                  )}
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
