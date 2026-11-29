'use client';

import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useActionMutation } from '@/hooks/use-action-mutation';
import { SUPPORTED_LOCALES } from '@/lib/i18n/locale';
import type { Locale } from '@/lib/i18n/locale';
import { manageOrganizationInvitationAction } from '../actions/manage-invitation';
import { invitationsKey } from '../invitations/list-query';
import { invitationLocale } from '../invitations/schema';
import { organizationMessages } from '../messages';

// The creation form is bound to the confirmed organization.
interface InvitePersonFormProps {
  locale: Locale;
  organizationId: string;
  userId: string;
}

/** Sends an invitation and refreshes the pending list even if delivery needs a retry. */
export function InvitePersonForm({ locale, organizationId, userId }: InvitePersonFormProps) {
  const copy = organizationMessages[locale].invitations;
  const router = useRouter();
  const form = useForm({
    defaultValues: { email: '', recipientLocale: locale },
    resolver: zodResolver(
      z.object({
        email: z
          .string()
          .trim()
          .pipe(z.email(copy.validation.email).max(254, copy.validation.email)),
        recipientLocale: invitationLocale,
      }),
    ),
  });
  const mutation = useActionMutation(manageOrganizationInvitationAction, {
    invalidates: () => [invitationsKey(userId, organizationId)],
  });
  const error = mutation.error?.message;
  const safeError =
    error && Object.values(copy.errors).some((message) => message === error)
      ? error
      : copy.errors.unexpected;

  return (
    <Panel className="max-w-2xl">
      <PanelHeading title={copy.create} />
      <Form {...form}>
        <form
          aria-label={copy.create}
          className="mt-4 flex flex-col gap-4"
          noValidate
          onSubmit={form.handleSubmit(({ email, recipientLocale }) => {
            mutation.mutate(
              { kind: 'create', organizationId, email, locale: recipientLocale },
              {
                onSuccess: () => form.reset({ email: '', recipientLocale }),
                onError: () => router.refresh(),
              },
            );
          }, mutation.reset)}
        >
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{copy.emailLabel}</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    type="email"
                    autoComplete="email"
                    maxLength={254}
                    required
                    disabled={mutation.isPending}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="recipientLocale"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{copy.localeLabel}</FormLabel>
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={mutation.isPending}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {SUPPORTED_LOCALES.map((language) => (
                      <SelectItem key={language} value={language}>
                        {copy.languages[language]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {safeError}
            </p>
          ) : null}
          {mutation.isSuccess ? (
            <p role="status" className="text-sm">
              {mutation.data?.delivered === false ? copy.deliveryFailed : copy.sent}
            </p>
          ) : null}
          <Button type="submit" className="self-start" disabled={mutation.isPending}>
            {mutation.isPending ? copy.sending : copy.send}
          </Button>
        </form>
      </Form>
    </Panel>
  );
}
