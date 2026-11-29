'use client';

import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Panel } from '@/components/panel';
import { PanelHeading } from '@/components/panel-heading';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useActionMutation } from '@/hooks/use-action-mutation';
import type { Locale } from '@/lib/i18n/locale';
import { renameOrganizationAction } from '../actions/workspace';
import { organizationMessages } from '../messages';
import { membershipsQueryKey } from '../workspaces/memberships-query';
import { renameOrganizationSchema } from '../workspaces/schemas';
import type { WorkspaceSummary } from '../workspaces/types';

// The form is scoped to a verified membership and its account's list cache.
interface RenameOrganizationFormProps {
  locale: Locale;
  userId: string;
  organization: WorkspaceSummary;
}

/** Saves the name of the current organization and refreshes the name in the picker and panel. */
export function RenameOrganizationForm({
  locale,
  organization,
  userId,
}: RenameOrganizationFormProps) {
  const copy = organizationMessages[locale];
  const { workspace } = copy;
  const router = useRouter();
  const form = useForm({
    values: { organizationId: organization.id, name: organization.name },
    resolver: zodResolver(renameOrganizationSchema(copy.validation.name)),
  });
  const mutation = useActionMutation(renameOrganizationAction, {
    invalidates: () => [membershipsQueryKey(userId)],
    refresh: true,
  });
  const error = mutation.error?.message;
  const safeError =
    error && Object.values(workspace.errors).some((message) => message === error)
      ? error
      : workspace.errors.renameFailed;

  return (
    <Panel className="flex max-w-2xl flex-col gap-4">
      <PanelHeading title={workspace.rename} />
      <Form {...form}>
        <form
          aria-label={workspace.rename}
          onSubmit={form.handleSubmit(
            (fields) => mutation.mutate(fields, { onError: () => router.refresh() }),
            mutation.reset,
          )}
          noValidate
          className="flex flex-col gap-4"
        >
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{workspace.name}</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    required
                    maxLength={80}
                    disabled={mutation.isPending}
                    autoComplete="organization"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {safeError}
            </p>
          ) : null}
          <Button
            type="submit"
            className="self-start"
            disabled={mutation.isPending || !form.formState.isDirty}
          >
            {mutation.isPending ? workspace.saving : workspace.save}
          </Button>
          {mutation.isSuccess ? (
            <p role="status" className="text-sm">
              {workspace.renamed}
            </p>
          ) : null}
        </form>
      </Form>
    </Panel>
  );
}
