import { EventEmitter } from 'node:events';
import type { Event } from '../types';

export type RealtimeEventType =
  | 'event_created'
  | 'event_updated'
  | 'event_deleted'
  | 'seats_updated';

export interface RealtimeEventPayload {
  type: RealtimeEventType;
  eventId: number;
  event?: Event;
  timestamp: string;
}

/** In-process pub/sub bus broadcasting event and seat updates to connected SSE clients. */
export class EventStreamService {
  private readonly emitter = new EventEmitter();

  constructor() {
    this.emitter.setMaxListeners(0);
  }

  publish(type: RealtimeEventType, eventId: number, event?: Event): void {
    const payload: RealtimeEventPayload = {
      type,
      eventId,
      event,
      timestamp: new Date().toISOString()
    };
    this.emitter.emit('update', payload);
  }

  subscribe(listener: (payload: RealtimeEventPayload) => void): () => void {
    this.emitter.on('update', listener);
    return () => {
      this.emitter.off('update', listener);
    };
  }
}
