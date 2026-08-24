'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { X } from 'lucide-react';
import { useAuth } from '@/context/auth-provider';
import { Spinner } from '@/components/ui/loader';

export default function MeetingRoomPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const containerRef = useRef<HTMLDivElement>(null);
  const zpRef = useRef<any>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  const appId = process.env.NEXT_PUBLIC_ZEGO_APP_ID;
  const serverSecret = process.env.NEXT_PUBLIC_ZEGO_SERVER_SECRET;

  useEffect(() => {
    let cancelled = false;

    async function join() {
      try {
        // The Zego SDK touches browser APIs at import time — import lazily here
        const { ZegoUIKitPrebuilt: Zego } = await import(
          '@zegocloud/zego-uikit-prebuilt'
        );
        if (!Zego || cancelled) return;
        if (!appId || !serverSecret) {
          setStatus('error');
          return;
        }
        const kitToken = Zego.generateKitTokenForTest(
          parseInt(appId, 10),
          serverSecret,
          id,
          crypto.randomUUID(),
          user?.name || 'Guest',
        );
        const zp = Zego.create(kitToken);
        zpRef.current = zp;
        zp.joinRoom({
          container: containerRef.current,
          scenario: { mode: Zego.GroupCall },
          turnOnMicrophoneWhenJoining: true,
          turnOnCameraWhenJoining: true,
          showPreJoinView: false,
          showScreenSharingButton: true,
        });
        setStatus('ready');
      } catch {
        if (!cancelled) setStatus('error');
      }
    }

    join();
    return () => {
      cancelled = true;
      try {
        zpRef.current?.destroy?.();
      } catch {
        // ignore cleanup errors
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  return (
    <div className="fixed inset-0 bg-slate-950">
      {/* Zego mounts itself into this container */}
      <div ref={containerRef} className="h-full w-full" />

      {status === 'loading' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-white">
          <Spinner className="h-8 w-8" />
          <p className="text-sm text-white/80">Joining room…</p>
        </div>
      )}

      {status === 'error' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-6 text-center text-white">
          <p className="font-display text-xl font-bold">Video calls not configured</p>
          <p className="max-w-md text-sm text-white/70">
            Set <code className="rounded bg-white/10 px-1.5 py-0.5">NEXT_PUBLIC_ZEGO_APP_ID</code> and{' '}
            <code className="rounded bg-white/10 px-1.5 py-0.5">NEXT_PUBLIC_ZEGO_SERVER_SECRET</code>{' '}
            in your environment to enable meeting rooms.
          </p>
          <Link
            href="/meeting"
            className="rounded-lg bg-white/10 px-4 py-2 text-sm font-medium hover:bg-white/20"
          >
            Back to meetings
          </Link>
        </div>
      )}

      <Link
        href="/meeting"
        aria-label="Leave room"
        className="absolute left-4 top-4 z-10 rounded-full bg-black/50 p-2.5 text-white backdrop-blur transition-colors hover:bg-black/70"
      >
        <X className="h-5 w-5" />
      </Link>

      <p className="absolute bottom-3 left-4 z-10 rounded-full bg-black/40 px-3 py-1 text-[10px] text-white/70 backdrop-blur">
        Room: {id?.slice(0, 8)}…
      </p>
    </div>
  );
}
