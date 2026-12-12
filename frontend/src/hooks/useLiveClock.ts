import { useEffect, useState } from 'react';

/** Returns a live Date ticking at the specified interval so countdowns and start-time checks stay current. */
export function useLiveClock(intervalMs = 15_000): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);

  return now;
}
