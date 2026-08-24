'use client';

import { useEffect, useState } from 'react';

/**
 * A clock that ticks so countdowns and "join now" gates re-render on their own
 * instead of going stale until the next navigation.
 *
 * Returns `0` on the server and on the first client render so hydration always
 * matches; callers should treat a falsy value as "not known yet".
 */
export function useNow(intervalMs = 30_000): number {
  const [now, setNow] = useState(0);

  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);

  return now;
}
