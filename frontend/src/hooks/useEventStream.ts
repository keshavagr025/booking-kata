import { useEffect, useRef, useState } from 'react';
import { apiUrl, getToken } from '../api/client';
import type { RealtimeEventPayload, StreamStatus } from '../types';

/** Subscribes to `/api/events/stream` using authenticated fetch streaming with auto-reconnect. */
export function useEventStream(
  enabled: boolean,
  onMessage: (payload: RealtimeEventPayload) => void
): StreamStatus {
  const [status, setStatus] = useState<StreamStatus>(enabled ? 'connecting' : 'offline');
  const handlerRef = useRef(onMessage);
  handlerRef.current = onMessage;

  useEffect(() => {
    const token = enabled ? getToken() : null;
    if (!enabled || !token) {
      setStatus('offline');
      return;
    }

    let cancelled = false;
    let controller = new AbortController();
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let retryDelayMs = 1000;

    async function connect() {
      if (cancelled) return;
      setStatus('connecting');
      controller = new AbortController();

      try {
        const response = await fetch(apiUrl('/api/events/stream'), {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal
        });

        if (!response.ok || !response.body) {
          throw new Error(`Stream unavailable (${response.status})`);
        }

        retryDelayMs = 1000;
        if (!cancelled) {
          setStatus('live');
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (!cancelled) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const frames = buffer.split(/\r?\n\r?\n/);
          buffer = frames.pop() ?? '';

          for (const frame of frames) {
            const dataLine = frame
              .split(/\r?\n/)
              .find((line) => line.startsWith('data:'));
            if (!dataLine) continue;
            try {
              const parsed = JSON.parse(dataLine.slice(5).trim()) as RealtimeEventPayload;
              handlerRef.current(parsed);
            } catch {
              // ignore malformed SSE frame
            }
          }
        }
      } catch {
        // connection dropped or aborted
      }

      if (!cancelled) {
        setStatus('connecting');
        retryTimer = setTimeout(() => {
          retryDelayMs = Math.min(retryDelayMs * 2, 15_000);
          void connect();
        }, retryDelayMs);
      }
    }

    void connect();

    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
      controller.abort();
    };
  }, [enabled]);

  return status;
}
