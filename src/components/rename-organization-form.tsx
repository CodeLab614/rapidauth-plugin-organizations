'use client';

import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { StatusNotice } from '@/components/status-notice';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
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
  const { isDirty } = form.formState;
  const error = mutation.error?.message;
  const safeError =
    error && Object.values(workspace.errors).some((message) => message === error)
      ? error
      : workspace.errors.renameFailed;

  return (
    <Form {...form}>
      <form
        aria-label={workspace.rename}
        onSubmit={form.handleSubmit(async (fields) => {
          try {
            await mutation.mutateAsync(fields);
          } catch {
            router.refresh();
            return;
          }
          form.reset(fields);
          toast.success(workspace.renamed);
        }, mutation.reset)}
        noValidate
        className="flex flex-col gap-4"
      >
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem className="space-y-[7px] sm:w-1/2">
              <FormLabel className="text-[13px] font-normal text-muted-foreground">
                {workspace.name}
              </FormLabel>
              <InputGroup size="panel">
                <InputGroupAddon>
                  <Building2 strokeWidth={1.5} aria-hidden="true" />
                </InputGroupAddon>
                <FormControl>
                  <InputGroupInput
                    {...field}
                    required
                    maxLength={80}
                    disabled={mutation.isPending}
                    autoComplete="organization"
                  />
                </FormControl>
              </InputGroup>
              <FormMessage />
            </FormItem>
          )}
        />
        {error ? <StatusNotice tone="error" title={safeError} /> : null}
        <div className="flex min-h-10 flex-wrap items-center justify-end gap-2.5">
          {isDirty ? (
            <>
              <span role="status" className="mr-auto text-[13px] text-muted-foreground">
                {workspace.unsaved}
              </span>
              <Button
                type="button"
                variant="piece"
                size="lg"
                disabled={mutation.isPending}
                onClick={() => {
                  form.reset();
                  mutation.reset();
                }}
              >
                {workspace.discard}
              </Button>
            </>
          ) : null}
          <Button type="submit" size="lg" disabled={!isDirty || mutation.isPending}>
            {mutation.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            {mutation.isPending ? workspace.saving : workspace.save}
          </Button>
        </div>
      </form>
    </Form>
  );
}
