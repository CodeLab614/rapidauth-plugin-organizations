import { expect, it } from 'vitest';
import { invitationLifetimeSeconds, invitationUrl } from './links';

it('uses the configured origin and preserves the opaque ID', () => {
  const url = new URL(invitationUrl('link-id', 'https://example.test/other'));
  expect(url.origin).toBe('https://example.test');
  expect(url.pathname).toBe('/extensions/organizations/invitation');
  expect(url.searchParams.get('id')).toBe('link-id');
  expect(invitationLifetimeSeconds).toBe(604800);
});
