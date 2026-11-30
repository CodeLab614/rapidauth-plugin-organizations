'use client';

import { useId, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { LogOut } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/dashboard/confirm-dialog';
import { StatusNotice } from '@/components/status-notice';
import { Button } from '@/components/ui/button';
import { useActionMutation } from '@/hooks/use-action-mutation';
import type { Locale } from '@/lib/i18n/locale';
import { manageOrganizationMemberAction } from '../actions/manage-member';
import { membersKey } from '../members/list-query';
import { organizationMessages } from '../messages';
import { membershipsQueryKey } from '../workspaces/memberships-query';

// The server supplies whether the current membership is allowed to leave.
interface LeaveOrganizationButtonProps {
  locale: Locale;
  userId: string;
  organizationId: string;
  canLeave: boolean;
}

/** Confirms departure and returns the member to their Organizations page. */
export function LeaveOrganizationButton({
  locale,
  userId,
  organizationId,
  canLeave,
}: LeaveOrganizationButtonProps) {
  const { members: copy, workspace } = organizationMessages[locale];
  const router = useRouter();
  const queryClient = useQueryClient();
  const reasonId = useId();
  const [open, setOpen] = useState(false);
  const directoryKey = membersKey(userId, organizationId);
  const workspacesKey = membershipsQueryKey(userId);
  const mutation = useActionMutation(manageOrganizationMemberAction, {
    invalidates: () => [directoryKey, workspacesKey],
  });

  const leave = async () => {
    try {
      await mutation.mutateAsync({ kind: 'leave', organizationId });
    } catch {
      void Promise.all([
        queryClient.resetQueries({ queryKey: directoryKey }),
        queryClient.resetQueries({ queryKey: workspacesKey }),
      ]);
      router.refresh();
      return;
    }
    toast.success(workspace.left);
    router.replace('/dashboard/extensions/organizations');
    router.refresh();
  };

  const error = mutation.error?.message;
  const safeError = Object.values(copy.errors).some((message) => message === error)
    ? error
    : copy.errors.unexpected;

  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <Button
        type="button"
        variant="danger"
        size="lg"
        disabled={!canLeave || mutation.isPending}
        aria-describedby={canLeave ? undefined : reasonId}
        onClick={() => {
          mutation.reset();
          setOpen(true);
        }}
      >
        <LogOut strokeWidth={1.5} aria-hidden="true" />
        {mutation.isPending ? copy.leaving : copy.leave}
      </Button>
      {canLeave ? (
        <ConfirmDialog
          open={open}
          onOpenChange={setOpen}
          title={copy.confirms.leave.title}
          description={copy.confirms.leave.description}
          confirmLabel={copy.leave}
          cancelLabel={copy.cancel}
          loadingLabel={copy.leaving}
          variant="destructive"
          icon={LogOut}
          onConfirm={leave}
        />
      ) : (
        <p id={reasonId} className="text-sm text-muted-foreground">
          {copy.lastOwner}
        </p>
      )}
      {error ? <StatusNotice tone="error" title={safeError} /> : null}
    </div>
  );
}
