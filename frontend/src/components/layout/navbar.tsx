'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import {
  Bookmark,
  BookOpen,
  CalendarDays,
  CreditCard,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Moon,
  Sun,
  UserRound,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/auth-provider';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/data-display';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/overlays';
import { CommandPaletteButton } from '@/components/layout/command-palette';
import { useSavedPosts } from '@/hooks/use-saved-posts';
import { useUnreadMessages } from '@/hooks/use-unread-messages';
import { cn, getProfileImage } from '@/lib/utils';

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn('flex items-center gap-2.5', className)}>
      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
        <GraduationCap className="h-[18px] w-[18px]" />
      </span>
      <span className="font-display text-[17px] font-bold tracking-tight">
        My<span className="text-primary">Tutor</span>
      </span>
    </Link>
  );
}

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const isDark = resolvedTheme === 'dark';

  return (
    <Button
      variant="ghost"
      size="icon"
      // `theme` can be "system"; toggling off the *resolved* value is what makes
      // one click actually flip the appearance.
      aria-label={mounted ? `Switch to ${isDark ? 'light' : 'dark'} mode` : 'Toggle theme'}
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
    >
      <Sun className="h-4 w-4 dark:hidden" />
      <Moon className="hidden h-4 w-4 dark:block" />
    </Button>
  );
}

const appLinks = [
  { href: '/overview', label: 'Overview', icon: LayoutDashboard },
  { href: '/home', label: 'Feed', icon: BookOpen },
  { href: '/tutors', label: 'Tutors', icon: GraduationCap },
  { href: '/meeting', label: 'Sessions', icon: CalendarDays },
  { href: '/chats', label: 'Messages', icon: MessageSquare },
];

export function Navbar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const { count: savedCount } = useSavedPosts(user?.id);
  const { count: unreadCount } = useUnreadMessages(user?.id);

  async function handleLogout() {
    await logout();
    toast.success('Signed out.');
    router.push('/');
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-card/80 backdrop-blur-md supports-[backdrop-filter]:bg-card/70">
      <div className="container flex h-14 items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-6">
          <Logo />
          {user && (
            <nav className="hidden items-center gap-0.5 md:flex">
              {appLinks.map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    'relative rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground',
                    pathname.startsWith(href) && 'bg-secondary text-foreground',
                  )}
                >
                  {label}
                  {href === '/chats' && unreadCount > 0 && (
                    <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-destructive" />
                  )}
                </Link>
              ))}
            </nav>
          )}
        </div>

        <div className="flex items-center gap-1">
          {user && <CommandPaletteButton className="mr-1" />}
          {user && (
            <Button
              variant="ghost"
              size="icon"
              asChild
              aria-label={`Saved tuitions${savedCount ? ` (${savedCount})` : ''}`}
            >
              <Link href="/saved" className="relative">
                <Bookmark
                  className={cn('h-4 w-4', pathname.startsWith('/saved') && 'fill-current')}
                />
                {savedCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground">
                    {savedCount > 9 ? '9+' : savedCount}
                  </span>
                )}
              </Link>
            </Button>
          )}
          <ThemeToggle />
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="rounded-md p-0.5 ring-primary focus:outline-none focus:ring-2 focus:ring-offset-1">
                  <Avatar className="h-8 w-8 rounded-md">
                    {user.profileImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={getProfileImage(user.profileImage)}
                        alt={user.name}
                        className="h-full w-full rounded-md object-cover"
                      />
                    ) : (
                      <AvatarFallback name={user.name} className="rounded-md" />
                    )}
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <p className="truncate text-sm font-semibold text-foreground">{user.name}</p>
                  <p className="truncate text-xs font-normal">{user.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push('/overview')}>
                  <LayoutDashboard /> Overview
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => router.push(`/profile/${user.id}`)}>
                  <UserRound /> My profile
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => router.push('/saved')}>
                  <Bookmark /> Saved tuitions
                </DropdownMenuItem>
                {user.role === 'STUDENT' && (
                  <DropdownMenuItem onClick={() => router.push('/create-post')}>
                    <BookOpen /> Post a tuition
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => router.push('/payment-history')}>
                  <CreditCard /> Payment history
                </DropdownMenuItem>
                {user.role === 'ADMIN' && (
                  <DropdownMenuItem onClick={() => router.push('/dashboard')}>
                    <LayoutDashboard /> Admin console
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem destructive onClick={handleLogout}>
                  <LogOut /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Button variant="outline" size="sm" asChild>
                <Link href="/student/signin">Sign in</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/student/signup">Get started</Link>
              </Button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
