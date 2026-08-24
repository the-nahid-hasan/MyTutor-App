'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { api, SOCKET_URL } from '@/lib/api';
import type { ChatMessage, ConnectedAccount, User } from '@/lib/types';

export function otherUserOf(
  conversation: ConnectedAccount,
  userId?: string,
): Partial<User> {
  return conversation.userId === userId
    ? conversation.ContactUser
    : conversation.User;
}

export function useChat(userId: string | undefined) {
  const socketRef = useRef<Socket | null>(null);
  const [conversations, setConversations] = useState<ConnectedAccount[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [typingUser, setTypingUser] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const activeIdRef = useRef<string | null>(null);
  activeIdRef.current = activeConversationId;

  // ---- socket lifecycle ------------------------------------------------------
  useEffect(() => {
    if (!userId) return;
    const socket = io(SOCKET_URL, {
      query: { userId },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
    });
    socketRef.current = socket;

    socket.on('onlineUsers', (users: string[]) => setOnlineUsers(users));

    socket.on('newMessage', (message: ChatMessage) => {
      if (message.connectedId === activeIdRef.current) {
        setMessages((prev) =>
          prev.some((m) => m.id === message.id) ? prev : [...prev, message],
        );
      }
    });

    socket.on('messageDeleted', (messageId: string) => {
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
    });

    socket.on('messageStatus', ({ messageId, status }: { messageId: string; status: string }) => {
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, status } : m)),
      );
    });

    socket.on('userTyping', ({ connectedId, isTyping }: { connectedId: string; isTyping: boolean }) => {
      if (isTyping) {
        setTypingUser(connectedId);
        setTimeout(() => setTypingUser(null), 2500);
      } else {
        setTypingUser(null);
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [userId]);

  // ---- data loading -----------------------------------------------------------
  const loadConversations = useCallback(async () => {
    if (!userId) return;
    setLoadingConversations(true);
    try {
      const { data } = await api.get(`/chat/users/connected/${userId}`);
      setConversations(data.connectedUsers ?? []);
    } catch {
      // silent — page shows empty state
    } finally {
      setLoadingConversations(false);
    }
  }, [userId]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (!activeConversationId) return;
    let cancelled = false;
    setLoadingMessages(true);
    api
      .get(`/chat/chats/${activeConversationId}`)
      .then(({ data }) => {
        if (cancelled) return;
        setMessages(data.chat ?? []);
        socketRef.current?.emit('joinConversation', activeConversationId);
        const unread = (data.chat ?? [])
          .filter(
            (m: ChatMessage) => m.receiverId === userId && m.status !== 'read',
          )
          .map((m: ChatMessage) => m.id);
        if (unread.length > 0) {
          socketRef.current?.emit('markAsRead', {
            messageIds: unread,
            connectedId: activeConversationId,
          });
        }
      })
      .catch(() => undefined)
      .finally(() => !cancelled && setLoadingMessages(false));
    return () => {
      cancelled = true;
    };
  }, [activeConversationId, userId]);

  // ---- actions ------------------------------------------------------------------
  const sendMessage = useCallback(
    async (text: string) => {
      const conversation = conversations.find(
        (c) => c.id === activeConversationId,
      );
      if (!conversation || !userId || !text.trim()) return;
      const receiverId =
        conversation.userId === userId
          ? conversation.contactUserId
          : conversation.userId;
      setSending(true);
      socketRef.current?.emit(
        'sendMessage',
        {
          senderId: userId,
          receiverId,
          message: text.trim(),
          connectedId: conversation.id,
        },
        (res: { success: boolean; message?: ChatMessage }) => {
          setSending(false);
          if (res?.success && res.message && res.message.connectedId === activeIdRef.current) {
            setMessages((prev) =>
              prev.some((m) => m.id === res.message!.id)
                ? prev
                : [...prev, res.message!],
            );
          }
        },
      );
    },
    [conversations, activeConversationId, userId],
  );

  const sendImage = useCallback(
    async (file: File) => {
      const conversation = conversations.find(
        (c) => c.id === activeConversationId,
      );
      if (!conversation || !userId) return;
      const fd = new FormData();
      fd.append('image', file);
      const { data } = await api.post('/chat/upload-image', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await sendMessage(data.url);
    },
    [conversations, activeConversationId, userId, sendMessage],
  );

  const deleteMessage = useCallback((messageId: string) => {
    socketRef.current?.emit('deleteMessage', {
      messageId,
      connectedId: activeIdRef.current,
    });
  }, []);

  const emitTyping = useCallback((isTyping: boolean) => {
    socketRef.current?.emit('typing', {
      connectedId: activeIdRef.current,
      isTyping,
    });
  }, []);

  const activeConversation = conversations.find(
    (c) => c.id === activeConversationId,
  );

  return {
    conversations,
    activeConversation,
    activeConversationId,
    setActiveConversationId,
    messages,
    onlineUsers,
    typingUser,
    sending,
    loadingConversations,
    loadingMessages,
    sendMessage,
    sendImage,
    deleteMessage,
    emitTyping,
  };
}
