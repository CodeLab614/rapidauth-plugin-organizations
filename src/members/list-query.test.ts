import { afterEach, expect, it, vi } from 'vitest';
import { membersKey, membersListing, membersQueryOptions } from './list-query';

afterEach(() => vi.unstubAllGlobals());

it('isolates the cache by account and organization and encodes the requested organization', async () => {
  const options = membersQueryOptions('user', 'org/a');
  expect(options.queryKey).toEqual([...membersKey('user', 'org/a'), '']);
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

it('keys the search, filters and sort under the organization prefix and sends them with the cursor', async () => {
  const query = { q: 'Ada Norte', role: 'owner,admin', status: 'active', sort: 'joined:desc' };
  const options = membersQueryOptions('user', 'org', query);
  expect(options.queryKey).not.toEqual(
    membersQueryOptions('user', 'org', { ...query, status: 'suspended' }).queryKey,
  );
  expect(options.queryKey).not.toEqual(
    membersQueryOptions('user', 'org', { ...query, sort: 'joined:asc' }).queryKey,
  );
  const fetch = vi.fn().mockResolvedValue(Response.json({ rows: [] }));
  vi.stubGlobal('fetch', fetch);
  const { signal } = new AbortController();
  if (typeof options.queryFn !== 'function') {
    throw new Error('Expected a query function.');
  }
  const context = { pageParam: 'next', signal } as Parameters<typeof options.queryFn>[0];
  await options.queryFn(context);
  expect(fetch.mock.calls[0][0]).toBe(
    '/api/extensions/organizations/members/org?q=Ada+Norte&role=owner%2Cadmin&status=active&sort=joined%3Adesc&cursor=next',
  );
});

it('accepts declared list values and rejects unsupported filters and sorts', () => {
  expect(
    membersListing.querySchema.parse({ role: 'owner,admin', status: 'active,suspended' }),
  ).toMatchObject({
    role: ['owner', 'admin'],
    status: ['active', 'suspended'],
    sort: 'joined:asc',
  });
  expect(membersListing.querySchema.safeParse({ role: 'moderator' }).success).toBe(false);
  expect(membersListing.querySchema.safeParse({ sort: 'email:asc' }).success).toBe(false);
});
