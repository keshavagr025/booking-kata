import { describe, expect, it } from 'vitest';
import { apiUrl } from '../src/api/client';

describe('API URL builder', () => {
  it('normalizes leading slashes when building endpoint URLs', () => {
    expect(apiUrl('/api/events')).toMatch(/\/api\/events$/);
    expect(apiUrl('api/events/stream')).toMatch(/\/api\/events\/stream$/);
  });
});
