import { AppError } from '../types';

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/** Parses a positive integer route parameter such as `:id`. */
export function parsePositiveIntId(raw: unknown, label = 'ID'): number {
  const str = typeof raw === 'string' ? raw.trim() : String(raw ?? '');
  if (!/^\d+$/.test(str)) {
    throw new AppError(400, `Invalid ${label}.`);
  }
  const value = Number(str);
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new AppError(400, `Invalid ${label}.`);
  }
  return value;
}

/** Parses a finite non-negative number, rejecting booleans, empty strings, and non-numeric values. */
export function parseNonNegativeNumber(raw: unknown, fieldName: string): number {
  if (typeof raw === 'boolean' || raw === null || raw === undefined) {
    throw new AppError(400, `${fieldName} must be a number of 0 or more.`);
  }
  if (typeof raw === 'string' && raw.trim() === '') {
    throw new AppError(400, `${fieldName} must be a number of 0 or more.`);
  }
  const value = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(value) || value < 0) {
    throw new AppError(400, `${fieldName} must be a number of 0 or more.`);
  }
  return value;
}

/** Parses a whole integer >= minValue, rejecting booleans, floats, empty strings, and non-numeric inputs. */
export function parseWholeInteger(raw: unknown, fieldName: string, minValue: number): number {
  if (typeof raw === 'boolean' || raw === null || raw === undefined) {
    throw new AppError(400, `${fieldName} must be a whole number of at least ${minValue}.`);
  }
  if (typeof raw === 'string' && raw.trim() === '') {
    throw new AppError(400, `${fieldName} must be a whole number of at least ${minValue}.`);
  }
  if (typeof raw !== 'number' && typeof raw !== 'string') {
    throw new AppError(400, `${fieldName} must be a whole number of at least ${minValue}.`);
  }
  const value = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isInteger(value) || value < minValue) {
    throw new AppError(400, `${fieldName} must be a whole number of at least ${minValue}.`);
  }
  return value;
}

/** Strictly requires a native JSON integer (not string/boolean/float) for booking ticket counts and seat additions. */
export function parseStrictPositiveInteger(raw: unknown, message: string): number {
  if (typeof raw !== 'number' || !Number.isInteger(raw) || raw < 1) {
    throw new AppError(400, message);
  }
  return raw;
}

/** Normalizes a search date string; date-only inputs expand to start or end of that UTC day. */
export function parseSearchDateBoundary(
  raw: string | undefined,
  bound: 'start' | 'end',
  fieldName: string
): string | undefined {
  if (!raw || raw.trim() === '') {
    return undefined;
  }
  const trimmed = raw.trim();
  const normalized = DATE_ONLY_REGEX.test(trimmed)
    ? `${trimmed}T${bound === 'start' ? '00:00:00.000Z' : '23:59:59.999Z'}`
    : trimmed;

  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError(400, `${fieldName} must be a valid date.`);
  }
  return parsed.toISOString();
}
