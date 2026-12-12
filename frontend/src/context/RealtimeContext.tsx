import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { useEventStream } from '../hooks/useEventStream';
import { useLiveClock } from '../hooks/useLiveClock';
import type { RealtimeEventPayload, StreamStatus } from '../types';

type EventListener = (payload: RealtimeEventPayload) => void;

interface RealtimeContextValue {
  status: StreamStatus;
  now: Date;
  lastUpdateAt: string | null;
  recentUpdatedIds: Set<number>;
  subscribe: (listener: EventListener) => () => void;
}

const RealtimeContext = createContext<RealtimeContextValue | undefined>(undefined);

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const now = useLiveClock(15_000);
  const listenersRef = useRef(new Set<EventListener>());
  const timersRef = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const [lastUpdateAt, setLastUpdateAt] = useState<string | null>(null);
  const [recentUpdatedIds, setRecentUpdatedIds] = useState<Set<number>>(new Set());

  const handleMessage = useCallback((payload: RealtimeEventPayload) => {
    setLastUpdateAt(payload.timestamp);

    if (payload.eventId) {
      setRecentUpdatedIds((prev) => {
        const next = new Set(prev);
        next.add(payload.eventId);
        return next;
      });
      const existingTimer = timersRef.current.get(payload.eventId);
      if (existingTimer) clearTimeout(existingTimer);
      timersRef.current.set(
        payload.eventId,
        setTimeout(() => {
          setRecentUpdatedIds((prev) => {
            const next = new Set(prev);
            next.delete(payload.eventId);
            return next;
          });
          timersRef.current.delete(payload.eventId);
        }, 3000)
      );
    }

    listenersRef.current.forEach((listener) => listener(payload));
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const status = useEventStream(Boolean(user), handleMessage);

  const subscribe = useCallback((listener: EventListener) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  const value = useMemo<RealtimeContextValue>(
    () => ({ status, now, lastUpdateAt, recentUpdatedIds, subscribe }),
    [status, now, lastUpdateAt, recentUpdatedIds, subscribe]
  );

  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
}

export function useRealtime(): RealtimeContextValue {
  const context = useContext(RealtimeContext);
  if (!context) {
    return {
      status: 'offline',
      now: new Date(),
      lastUpdateAt: null,
      recentUpdatedIds: new Set<number>(),
      subscribe: () => () => undefined
    };
  }
  return context;
}
