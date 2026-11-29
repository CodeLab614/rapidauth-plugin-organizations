import { afterEach, expect, it, vi } from 'vitest';
import { membershipsQueryOptions } from './memberships-query';

afterEach(() => vi.unstubAllGlobals());

it('isolates the query by user and sends only paging controls to the server', async () => {
  const options = membershipsQueryOptions('account-one');
  const another = membershipsQueryOptions('account-two');
  expect(options.queryKey).not.toEqual(another.queryKey);

  const page = { rows: [], nextCursor: null, limit: 25 };
  const fetch = vi.fn().mockResolvedValue(Response.json(page));
  vi.stubGlobal('fetch', fetch);
  const { signal } = new AbortController();
  const context = { pageParam: 'next', signal } as Parameters<
    NonNullable<Exclude<typeof options.queryFn, symbol>>
  >[0];
  if (typeof options.queryFn !== 'function') {
    throw new Error('Expected a membership query function');
  }
  await expect(options.queryFn(context)).resolves.toEqual(page);
  expect(fetch).toHaveBeenCalledWith('/api/extensions/organizations/memberships?cursor=next', {
    signal,
    headers: { Accept: 'application/json' },
  });
});
