'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { io } from 'socket.io-client';
import { SOCKET_URL } from '@/lib/api';
import type { ChatMessage } from '@/lib/types';

/**
 * Live count of messages that arrived for you while you were elsewhere in the
 * app.
 *
 * Deliberately session-scoped: the API exposes no unread-count endpoint, so
 * this is "new since you opened the app", not an all-time unread total. It
 * resets whenever you visit /chats.
 */
export function useUnreadMessages(userId?: string | null) {
  const pathname = usePathname();
  const [count, setCount] = useState(0);
  const onChats = pathname.startsWith('/chats');

  useEffect(() => {
    if (onChats) setCount(0);
  }, [onChats, pathname]);

  useEffect(() => {
    if (!userId) return;
    const socket = io(SOCKET_URL, {
      query: { userId },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
    });

    socket.on('newMessage', (message: ChatMessage) => {
      // Only count what was sent *to* you, and not while you're reading chats.
      if (message.receiverId !== userId) return;
      if (window.location.pathname.startsWith('/chats')) return;
      setCount((current) => Math.min(current + 1, 99));
    });

    return () => {
      socket.disconnect();
    };
  }, [userId]);

  return { count, clear: () => setCount(0) };
}
