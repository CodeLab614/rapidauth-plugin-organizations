import { beforeEach, expect, it, vi } from 'vitest';
import { readWorkspaceSelection } from './read-selection';

// The account and membership calls represent scoped server reads.
const reads = vi.hoisted(() => ({ account: vi.fn(), membership: vi.fn() }));

vi.mock('./read-workspace', () => ({
  readWorkspaceAccount: reads.account,
  readOrganizationMembership: reads.membership,
}));

beforeEach(() => vi.resetAllMocks());

it('does not resolve a membership for an ineligible session', async () => {
  reads.account.mockResolvedValue(null);
  await expect(readWorkspaceSelection('user', 'session')).resolves.toEqual({
    eligible: false,
    active: null,
    unavailable: false,
  });
  expect(reads.membership).not.toHaveBeenCalled();
});

it('lets an eligible account return to personal when its saved selection is unavailable', async () => {
  reads.account.mockResolvedValue({ activeOrganizationId: 'org' });
  reads.membership.mockResolvedValue(null);
  await expect(readWorkspaceSelection('user', 'session')).resolves.toEqual({
    eligible: true,
    active: null,
    unavailable: true,
  });
  expect(reads.account).toHaveBeenCalledWith({ user: { id: 'user' }, session: { id: 'session' } });
  expect(reads.membership).toHaveBeenCalledWith('user', 'org');
});
