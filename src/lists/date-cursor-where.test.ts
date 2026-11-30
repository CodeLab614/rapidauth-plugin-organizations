import { expect, it } from 'vitest';
import { dateCursorWhere } from './date-cursor-where';

it.each(['asc', 'desc'] as const)(
  'continues in %s order and preserves the ID tie-breaker',
  (dir) => {
    const date = new Date('2026-11-29T00:00:00.000Z');
    const cmp = dir === 'asc' ? 'gt' : 'lt';
    expect(dateCursorWhere(null, dir)).toBeUndefined();
    expect(dateCursorWhere([date.toISOString(), 'id'], dir)).toEqual({
      OR: [{ createdAt: { [cmp]: date } }, { createdAt: date, id: { [cmp]: 'id' } }],
    });
  },
);
