import { afterEach, expect, it, vi } from 'vitest';
import { membersKey, membersQueryOptions } from './list-query';

afterEach(() => vi.unstubAllGlobals());

it('isolates the cache by account and organization and encodes the requested organization', async () => {
  const options = membersQueryOptions('user', 'org/a');
  expect(options.queryKey).toEqual(membersKey('user', 'org/a'));
  expect(membersKey('user', 'org/a')).not.toEqual(membersKey('user', 'other'));
  expect(membersKey('user', 'org/a')).not.toEqual(membersKey('other', 'org/a'));
  const fetch = vi.fn().mockResolvedValue(Response.json({ rows: [] }));
  vi.stubGlobal('fetch', fetch);
  const { signal } = new AbortController();
  if (typeof options.queryFn !== 'function') {
    throw new Error('Expected a query function.');
  }
  const context = { pageParam: 'next', signal } as Parameters<typeof options.queryFn>[0];
  await expect(options.queryFn(context)).resolves.toEqual({ rows: [] });
  expect(fetch).toHaveBeenCalledWith('/api/extensions/organizations/members/org%2Fa?cursor=next', {
    signal,
    headers: { Accept: 'application/json' },
  });
});
