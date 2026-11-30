import type { ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ConfirmDialog } from '@/components/dashboard/confirm-dialog';
import { membersKey } from '../members/list-query';
import { organizationMessages } from '../messages';
import { membershipsQueryKey } from '../workspaces/memberships-query';
import { LeaveOrganizationButton } from './leave-organization-button';

const {
  captureDialog,
  mutateAsync,
  refresh,
  replace,
  reset,
  resetQueries,
  success,
  useActionMutation,
} = vi.hoisted(() => ({
  captureDialog: vi.fn<(props: ComponentProps<typeof ConfirmDialog>) => void>(),
  mutateAsync: vi.fn(),
  refresh: vi.fn(),
  replace: vi.fn(),
  reset: vi.fn(),
  resetQueries: vi.fn(),
  success: vi.fn(),
  useActionMutation: vi.fn(),
}));

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh, replace }) }));
vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useQueryClient: () => ({ resetQueries }),
}));
vi.mock('sonner', () => ({ toast: { success } }));
vi.mock('@/hooks/use-action-mutation', () => ({ useActionMutation }));
vi.mock('@/components/dashboard/confirm-dialog', () => ({
  ConfirmDialog: (props: ComponentProps<typeof ConfirmDialog>) => {
    captureDialog(props);
    return null;
  },
}));
vi.mock('../actions/manage-member', () => ({ manageOrganizationMemberAction: vi.fn() }));

const copy = organizationMessages.es.members;

function renderButton(canLeave = true) {
  return renderToStaticMarkup(
    <LeaveOrganizationButton
      locale="es"
      organizationId="org"
      userId="viewer"
      canLeave={canLeave}
    />,
  );
}

describe('LeaveOrganizationButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mutateAsync.mockResolvedValue({ organizationId: 'org' });
    resetQueries.mockResolvedValue(undefined);
    useActionMutation.mockReturnValue({ mutateAsync, isPending: false, error: null, reset });
  });

  it('explains why the last owner cannot leave', () => {
    const html = renderButton(false);

    expect(html).toContain('disabled');
    expect(html).toContain(copy.lastOwner);
    expect(captureDialog).not.toHaveBeenCalled();
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it('confirms departure, invalidates the affected data and returns to Organizations', async () => {
    const html = renderButton();

    expect(html).toContain(copy.leave);
    expect(mutateAsync).not.toHaveBeenCalled();
    const [dialog] = captureDialog.mock.lastCall!;
    expect(dialog).toMatchObject({ title: copy.confirms.leave.title, open: false });
    await dialog.onConfirm?.();

    expect(mutateAsync).toHaveBeenCalledExactlyOnceWith({ kind: 'leave', organizationId: 'org' });
    expect(useActionMutation.mock.lastCall![1].invalidates()).toEqual([
      membersKey('viewer', 'org'),
      membershipsQueryKey('viewer'),
    ]);
    expect(success).toHaveBeenCalledWith(organizationMessages.es.workspace.left);
    expect(replace).toHaveBeenCalledWith('/dashboard/extensions/organizations');
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('reloads changed permissions and reports the failure without leaving the page', async () => {
    const error = new Error(copy.errors.forbidden);
    mutateAsync.mockRejectedValue(error);
    useActionMutation.mockReturnValue({ mutateAsync, isPending: false, error, reset });

    expect(renderButton()).toContain(copy.errors.forbidden);
    await captureDialog.mock.lastCall![0].onConfirm?.();

    expect(resetQueries).toHaveBeenCalledWith({ queryKey: membersKey('viewer', 'org') });
    expect(resetQueries).toHaveBeenCalledWith({ queryKey: membershipsQueryKey('viewer') });
    expect(refresh).toHaveBeenCalledOnce();
    expect(replace).not.toHaveBeenCalled();
  });
});
