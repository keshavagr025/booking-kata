export function nowIso(): string {
  return new Date().toISOString();
}

export function isPast(isoDate: string, now: Date = new Date()): boolean {
  return new Date(isoDate).getTime() <= now.getTime();
}
