'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useRouter } from 'next/navigation';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { useTheme } from 'next-themes';
import {
  BookOpen,
  CalendarDays,
  Command as CommandIcon,
  CreditCard,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Moon,
  Plus,
  Search,
  Star,
  Sun,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/auth-provider';
import type { Post, Tutor } from '@/lib/types';
import { cn, parseFee, parseSkills } from '@/lib/utils';

/* --------------------------- open/close singleton --------------------------- */
/**
 * A module-level trigger rather than a context: the navbar also renders on the
 * public landing page, where no palette is mounted. Calling this there is a
 * harmless no-op instead of a provider error.
 */
const openListeners = new Set<() => void>();

export function openCommandPalette() {
  openListeners.forEach((listener) => listener());
}

/* ------------------------------- search cache ------------------------------- */
const CACHE_TTL = 60_000;
let cache: { at: number; posts: Post[]; tutors: Tutor[] } | null = null;

async function loadSearchData() {
  if (cache && Date.now() - cache.at < CACHE_TTL) return cache;
  const [postsRes, tutorsRes] = await Promise.allSettled([
    api.get('/posts'),
    api.get('/profile/allTutors'),
  ]);
  cache = {
    at: Date.now(),
    posts: postsRes.status === 'fulfilled' ? (postsRes.value.data.posts ?? []) : [],
    tutors: tutorsRes.status === 'fulfilled' ? (tutorsRes.value.data.tutors ?? []) : [],
  };
  return cache;
}

/* ---------------------------------- types ---------------------------------- */
interface Item {
  id: string;
  label: string;
  hint?: string;
  icon: LucideIcon;
  keywords?: string;
  run: () => void;
}

interface Group {
  heading: string;
  items: Item[];
}

const MAX_PER_GROUP = 6;

export function CommandPalette() {
  const router = useRouter();
  const { user, logout, isStudent } = useAuth();
  const { theme, setTheme } = useTheme();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [data, setData] = useState<{ posts: Post[]; tutors: Tutor[] }>({
    posts: [],
    tutors: [],
  });
  const listRef = useRef<HTMLDivElement>(null);

  /* -------------------------------- triggers -------------------------------- */
  useEffect(() => {
    const show = () => setOpen(true);
    openListeners.add(show);
    return () => {
      openListeners.delete(show);
    };
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const isModK = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k';
      if (isModK) {
        event.preventDefault();
        setOpen((v) => !v);
        return;
      }
      // "/" is a shortcut only when the user isn't already typing somewhere.
      if (event.key === '/' && !event.metaKey && !event.ctrlKey) {
        const target = event.target as HTMLElement | null;
        const typing =
          target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.isContentEditable);
        if (!typing) {
          event.preventDefault();
          setOpen(true);
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Fetch lazily on first open; the module cache makes reopening instant.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    loadSearchData().then((result) => {
      if (!cancelled) setData({ posts: result.posts, tutors: result.tutors });
    });
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActive(0);
    }
  }, [open]);

  const go = useCallback(
    (href: string) => {
      setOpen(false);
      router.push(href);
    },
    [router],
  );

  /* --------------------------------- groups --------------------------------- */
  const groups = useMemo<Group[]>(() => {
    const q = query.trim().toLowerCase();
    const matches = (...fields: (string | null | undefined)[]) =>
      !q || fields.filter(Boolean).join(' ').toLowerCase().includes(q);

    const actions: Item[] = [
      {
        id: 'a-overview',
        label: 'Overview',
        hint: 'Your dashboard',
        icon: LayoutDashboard,
        keywords: 'dashboard home stats',
        run: () => go('/overview'),
      },
      {
        id: 'a-feed',
        label: 'Tuition feed',
        hint: 'Browse requests',
        icon: BookOpen,
        keywords: 'posts browse requests',
        run: () => go('/home'),
      },
      {
        id: 'a-tutors',
        label: 'Find tutors',
        icon: GraduationCap,
        keywords: 'teachers search',
        run: () => go('/tutors'),
      },
      {
        id: 'a-saved',
        label: 'Saved tuitions',
        icon: Star,
        keywords: 'bookmarks shortlist',
        run: () => go('/saved'),
      },
      {
        id: 'a-meetings',
        label: 'Sessions',
        hint: 'Calendar & join links',
        icon: CalendarDays,
        keywords: 'meetings calendar schedule',
        run: () => go('/meeting'),
      },
      {
        id: 'a-chats',
        label: 'Messages',
        icon: MessageSquare,
        keywords: 'chat inbox',
        run: () => go('/chats'),
      },
      {
        id: 'a-payments',
        label: 'Payment history',
        icon: CreditCard,
        keywords: 'invoices billing receipts',
        run: () => go('/payment-history'),
      },
      ...(isStudent
        ? [
            {
              id: 'a-create',
              label: 'Post a tuition',
              icon: Plus,
              keywords: 'new request create',
              run: () => go('/create-post'),
            } satisfies Item,
          ]
        : []),
      ...(user
        ? [
            {
              id: 'a-profile',
              label: 'My profile',
              icon: UserRound,
              keywords: 'account settings',
              run: () => go(`/profile/${user.id}`),
            } satisfies Item,
          ]
        : []),
      {
        id: 'a-theme',
        label: theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode',
        icon: theme === 'dark' ? Sun : Moon,
        keywords: 'theme dark light appearance',
        run: () => {
          setTheme(theme === 'dark' ? 'light' : 'dark');
          setOpen(false);
        },
      },
      {
        id: 'a-signout',
        label: 'Sign out',
        icon: LogOut,
        keywords: 'logout leave',
        run: async () => {
          setOpen(false);
          await logout();
          router.push('/');
        },
      },
    ];

    const postItems: Item[] = data.posts
      .filter((post) =>
        matches(post.subject, post.Class, post.medium, post.description, post.User?.name),
      )
      .slice(0, MAX_PER_GROUP)
      .map((post) => ({
        id: `p-${post.id}`,
        label: `${post.subject} — ${post.Class}`,
        hint: `৳${parseFee(post.fees).toLocaleString()}/mo · ${post.medium}`,
        icon: BookOpen,
        run: () => go(`/post/${post.id}`),
      }));

    const tutorItems: Item[] = data.tutors
      .filter((tutor) => matches(tutor.name, tutor.skills))
      .slice(0, MAX_PER_GROUP)
      .map((tutor) => ({
        id: `t-${tutor.id}`,
        label: tutor.name,
        hint:
          parseSkills(tutor.skills).slice(0, 3).join(' · ') ||
          (tutor.averageRating > 0 ? `${tutor.averageRating.toFixed(1)} ★` : 'New tutor'),
        icon: GraduationCap,
        run: () => go(`/profile/${tutor.id}`),
      }));

    const filteredActions = actions
      .filter((item) => matches(item.label, item.hint, item.keywords))
      .slice(0, q ? MAX_PER_GROUP : actions.length);

    return [
      { heading: 'Go to', items: filteredActions },
      { heading: 'Tuitions', items: postItems },
      { heading: 'Tutors', items: tutorItems },
    ].filter((group) => group.items.length > 0);
  }, [query, data, isStudent, user, theme, setTheme, logout, router, go]);

  // One flat list so ↑/↓ can cross group boundaries.
  const flat = useMemo(() => groups.flatMap((group) => group.items), [groups]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  // Keep the highlighted row in view as the selection moves.
  useEffect(() => {
    const node = listRef.current?.querySelector<HTMLElement>('[data-active="true"]');
    node?.scrollIntoView({ block: 'nearest' });
  }, [active, groups]);

  function onInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (flat.length === 0) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((i) => (i + 1) % flat.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((i) => (i - 1 + flat.length) % flat.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      flat[active]?.run();
    }
  }

  if (!user) return null;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          className="fixed left-1/2 top-[12vh] z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-xl border bg-card shadow-lifted duration-150 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
          aria-label="Command palette"
        >
          <DialogPrimitive.Title className="sr-only">
            Search and jump to anywhere in MyTutor
          </DialogPrimitive.Title>

          <div className="flex items-center gap-3 border-b px-4">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onInputKeyDown}
              placeholder="Search tuitions, tutors or jump to a page…"
              aria-label="Search"
              className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            <kbd className="hidden shrink-0 rounded border bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:block">
              ESC
            </kbd>
          </div>

          <div
            ref={listRef}
            role="listbox"
            aria-label="Results"
            className="scrollbar-thin max-h-[min(60vh,26rem)] overflow-y-auto p-2"
          >
            {flat.length === 0 ? (
              <p className="px-3 py-10 text-center text-sm text-muted-foreground">
                Nothing matches &ldquo;{query}&rdquo;.
              </p>
            ) : (
              groups.map((group) => (
                <div key={group.heading} className="mb-1 last:mb-0">
                  <p className="label-micro px-3 py-1.5">{group.heading}</p>
                  {group.items.map((item) => {
                    const index = flat.indexOf(item);
                    const isActive = index === active;
                    return (
                      <button
                        key={item.id}
                        role="option"
                        aria-selected={isActive}
                        data-active={isActive}
                        onMouseEnter={() => setActive(index)}
                        onClick={item.run}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors',
                          isActive ? 'bg-accent text-accent-foreground' : 'text-foreground',
                        )}
                      >
                        <item.icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <span className="min-w-0 flex-1 truncate font-medium">
                          {item.label}
                        </span>
                        {item.hint && (
                          <span className="hidden shrink-0 truncate text-xs text-muted-foreground sm:block sm:max-w-[45%]">
                            {item.hint}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>

          <div className="flex items-center justify-between gap-3 border-t bg-secondary/40 px-4 py-2 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <CommandIcon className="h-3 w-3" /> Quick switcher
            </span>
            <span className="hidden gap-3 sm:flex">
              <span>↑↓ navigate</span>
              <span>↵ open</span>
            </span>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/** Navbar affordance so the shortcut is discoverable, not just documented. */
export function CommandPaletteButton({ className }: { className?: string }): ReactNode {
  const [isMac, setIsMac] = useState(false);
  useEffect(() => {
    setIsMac(/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent));
  }, []);

  return (
    <button
      type="button"
      onClick={openCommandPalette}
      aria-label="Open the quick switcher"
      className={cn(
        'hidden items-center gap-2 rounded-md border bg-background px-2.5 py-1.5 text-[13px] text-muted-foreground shadow-soft transition-colors hover:bg-secondary hover:text-foreground lg:flex',
        className,
      )}
    >
      <Search className="h-3.5 w-3.5" />
      <span>Search…</span>
      <kbd className="rounded border bg-secondary px-1.5 text-[10px] font-medium">
        {isMac ? '⌘' : 'Ctrl'}K
      </kbd>
    </button>
  );
}
