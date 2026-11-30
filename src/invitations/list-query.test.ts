import { afterEach, expect, it, vi } from 'vitest';
import { invitationsKey, invitationsQueryOptions } from './list-query';

afterEach(() => vi.unstubAllGlobals());

it('isolates cached rows by account and organization and requests the scoped route', async () => {
  const options = invitationsQueryOptions('user', 'org');
  expect(options.queryKey).toEqual([...invitationsKey('user', 'org'), '']);
  expect(invitationsKey('user', 'org')).not.toEqual(invitationsKey('user', 'other'));
  expect(invitationsKey('user', 'org')).not.toEqual(invitationsKey('other', 'org'));
  const fetch = vi.fn().mockResolvedValue(Response.json({ rows: [] }));
  vi.stubGlobal('fetch', fetch);
  const { signal } = new AbortController();
  if (typeof options.queryFn !== 'function') {
    throw new Error('Expected a query function.');
  }
  const context = { pageParam: 'next', signal } as Parameters<typeof options.queryFn>[0];
  await expect(options.queryFn(context)).resolves.toEqual({ rows: [] });
  expect(fetch).toHaveBeenCalledWith('/api/extensions/organizations/invitations/org?cursor=next', {
    signal,
    headers: { Accept: 'application/json' },
  });
});

it('isolates filtered and sorted results under the same organization cache root', () => {
  const query = { q: 'ana', status: 'expired', sort: 'sent:desc' };
  const options = invitationsQueryOptions('user', 'org', query);
  expect(options.queryKey).toEqual([
    ...invitationsKey('user', 'org'),
    'q=ana&status=expired&sort=sent%3Adesc',
  ]);
  expect(options.queryKey).not.toEqual(
    invitationsQueryOptions('user', 'org', { ...query, status: 'pending' }).queryKey,
  );
});
