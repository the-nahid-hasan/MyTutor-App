'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  CheckCheck,
  ChevronLeft,
  ImagePlus,
  MessageSquare,
  Send,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Avatar,
  AvatarFallback,
  EmptyState,
  Skeleton,
} from '@/components/ui/data-display';
import { useAuth } from '@/context/auth-provider';
import { getErrorMessage } from '@/lib/api';
import { cn, getProfileImage, initials } from '@/lib/utils';
import { otherUserOf, useChat } from '@/hooks/use-chat';
import type { ChatMessage } from '@/lib/types';

function isImageMessage(message?: string | null): boolean {
  if (!message) return false;
  return (
    message.startsWith('/uploads/') ||
    /\.(png|jpe?g|gif|webp|bmp)(\?.*)?$/i.test(message)
  );
}

function formatTime(date: string): string {
  return new Date(date).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function MessageBubble({
  message,
  own,
  onDelete,
}: {
  message: ChatMessage;
  own: boolean;
  onDelete: (id: string) => void;
}) {
  return (
    <div className={cn('group flex max-w-[75%]', own ? 'ml-auto' : '')}>
      <div
        className={cn(
          'relative px-3.5 py-2 text-sm shadow-sm',
          own
            ? 'rounded-2xl rounded-br-md bg-primary text-primary-foreground'
            : 'rounded-2xl rounded-bl-md bg-secondary text-secondary-foreground',
        )}
      >
        {isImageMessage(message.message) ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={message.message as string}
            alt="Shared image"
            className="max-w-[240px] rounded-lg"
          />
        ) : (
          <p className="whitespace-pre-line break-words">{message.message}</p>
        )}
        <div
          className={cn(
            'mt-1 flex items-center justify-end gap-1 text-[10px]',
            own ? 'text-primary-foreground/70' : 'text-muted-foreground',
          )}
        >
          {formatTime(message.createdAt)}
          {own &&
            (message.status === 'read' ? (
              <CheckCheck className="h-3 w-3" />
            ) : (
              <Check className="h-3 w-3" />
            ))}
        </div>
      </div>
      {own && (
        <button
          aria-label="Delete message"
          className="ml-1.5 self-center rounded-md p-1.5 text-muted-foreground opacity-0 transition-opacity hover:bg-secondary hover:text-destructive group-hover:opacity-100"
          onClick={() => onDelete(message.id)}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

export default function ChatsPage() {
  const { user } = useAuth();
  const {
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
  } = useChat(user?.id);

  const [draft, setDraft] = useState('');
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('list');
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, typingUser]);

  function handleTyping() {
    emitTyping(true);
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => emitTyping(false), 1500);
  }

  async function handleSend() {
    if (!draft.trim()) return;
    const text = draft;
    setDraft('');
    await sendMessage(text).catch((error) =>
      toast.error(getErrorMessage(error, 'Message failed')),
    );
  }

  async function handleImage(file: File) {
    try {
      await sendImage(file);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Image upload failed'));
    }
  }

  const otherUser = activeConversation
    ? otherUserOf(activeConversation, user?.id)
    : null;
  const otherIsOnline =
    otherUser && onlineUsers.includes(otherUser.id as string);

  return (
    <div className="container py-8">
      <div className="mx-auto flex h-[calc(100vh-11rem)] max-w-6xl overflow-hidden rounded-lg border bg-card shadow-soft">
        {/* Conversation list */}
        <div
          className={cn(
            'w-full shrink-0 flex-col border-r sm:flex sm:w-80',
            mobileView === 'chat' && 'hidden',
          )}
        >
          <div className="flex items-center gap-2 border-b px-5 py-4">
            <MessageSquare className="h-4 w-4 text-primary" />
            <h2 className="font-display font-semibold">Messages</h2>
            <span className="ml-auto text-xs text-muted-foreground">
              {conversations.length}
            </span>
          </div>

          <div className="scrollbar-thin flex-1 overflow-y-auto">
            {loadingConversations ? (
              <div className="space-y-3 p-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton className="h-11 w-11 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3.5 w-2/3" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={<MessageSquare />}
                  title="No conversations yet"
                  description="Find a tutor and start the conversation from their profile."
                />
                <Button variant="outline" className="mt-4 w-full" asChild>
                  <Link href="/tutors">Browse tutors</Link>
                </Button>
              </div>
            ) : (
              conversations.map((conversation) => {
                const other = otherUserOf(conversation, user?.id);
                const active = conversation.id === activeConversationId;
                const online = onlineUsers.includes(other.id as string);
                return (
                  <button
                    key={conversation.id}
                    className={cn(
                      'flex w-full items-center gap-3 border-b px-4 py-3.5 text-left transition-colors hover:bg-secondary/50',
                      active && 'bg-secondary',
                    )}
                    onClick={() => {
                      setActiveConversationId(conversation.id);
                      setMobileView('chat');
                    }}
                  >
                    <div className="relative shrink-0">
                      <Avatar>
                        {other.profileImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={getProfileImage(other.profileImage)}
                            alt={other.name ?? ''}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <AvatarFallback name={other.name} />
                        )}
                      </Avatar>
                      {online && (
                        <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card bg-emerald-500" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">
                        {other.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {other.role === 'TEACHER' ? 'Tutor' : 'Student'}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Chat area */}
        <div
          className={cn(
            'flex min-w-0 flex-1 flex-col',
            mobileView === 'list' && 'hidden sm:flex',
          )}
        >
          {!activeConversation ? (
            <div className="hidden flex-1 items-center justify-center sm:flex">
              <div className="max-w-xs text-center">
                <MessageSquare className="mx-auto mb-3 h-10 w-10 text-muted-foreground/50" />
                <p className="text-sm text-muted-foreground">
                  Select a conversation to start messaging.
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="flex items-center gap-3 border-b px-4 py-3">
                <button
                  className="rounded-md p-1 hover:bg-secondary sm:hidden"
                  aria-label="Back to conversations"
                  onClick={() => setMobileView('list')}
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <Avatar className="h-9 w-9">
                  {otherUser?.profileImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={getProfileImage(otherUser.profileImage)}
                      alt={otherUser?.name ?? ''}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <AvatarFallback name={otherUser?.name} />
                  )}
                </Avatar>
                <div>
                  <p className="text-sm font-semibold">{otherUser?.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {typingUser && typingUser !== user?.id
                      ? 'typing…'
                      : otherIsOnline
                        ? 'Online'
                        : 'Offline'}
                  </p>
                </div>
              </div>

              {/* Messages */}
              <div
                ref={scrollRef}
                className="scrollbar-thin flex-1 space-y-2.5 overflow-y-auto bg-background/40 p-4"
              >
                {loadingMessages ? (
                  <div className="space-y-3">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <Skeleton
                        key={i}
                        className={cn('h-10 w-1/3', i % 2 && 'ml-auto')}
                      />
                    ))}
                  </div>
                ) : messages.length === 0 ? (
                  <p className="py-10 text-center text-sm text-muted-foreground">
                    Say hello 👋 — messages are private between you two.
                  </p>
                ) : (
                  messages.map((message) => (
                    <MessageBubble
                      key={message.id}
                      message={message}
                      own={message.senderId === user?.id}
                      onDelete={deleteMessage}
                    />
                  ))
                )}
              </div>

              {/* Composer */}
              <div className="flex items-center gap-2 border-t p-3">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleImage(file);
                    e.target.value = '';
                  }}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Attach image"
                  onClick={() => fileRef.current?.click()}
                >
                  <ImagePlus className="h-[18px] w-[18px]" />
                </Button>
                <input
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    handleTyping();
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Write a message…"
                  className="h-10 flex-1 rounded-lg border-input bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
                />
                <Button
                  size="icon"
                  aria-label="Send message"
                  loading={sending}
                  onClick={handleSend}
                >
                  {!sending && <Send className="h-[18px] w-[18px]" />}
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
