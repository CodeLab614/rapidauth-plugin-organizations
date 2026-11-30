'use client';

import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Mail, Send, UserPlus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { StatusNotice } from '@/components/status-notice';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useActionMutation } from '@/hooks/use-action-mutation';
import { useDialogMotion } from '@/hooks/use-dialog-motion';
import { SUPPORTED_LOCALES, type Locale } from '@/lib/i18n/locale';
import { manageOrganizationInvitationAction } from '../actions/manage-invitation';
import { invitationsKey } from '../invitations/list-query';
import { invitationEmail, invitationLocale } from '../invitations/schema';
import { organizationMessages } from '../messages';

// The create form shares the validators used by the server action.
const inviteFormSchema = z.object({ email: invitationEmail, recipientLocale: invitationLocale });

// Sending is bound to a manager and one organization.
interface InvitePersonDialogProps {
  locale: Locale;
  organizationId: string;
  userId: string;
}

/** Opens the organization invitation form from the dashboard header. */
export function InvitePersonDialog({ locale, organizationId, userId }: InvitePersonDialogProps) {
  const copy = organizationMessages[locale].invitations;
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState<HTMLDivElement | null>(null);
  useDialogMotion(content, open);

  const form = useForm<
    z.input<typeof inviteFormSchema>,
    unknown,
    z.output<typeof inviteFormSchema>
  >({
    defaultValues: { email: '', recipientLocale: locale },
    resolver: zodResolver(inviteFormSchema),
  });
  const mutation = useActionMutation(manageOrganizationInvitationAction, {
    invalidates: () => [invitationsKey(userId, organizationId)],
    refresh: true,
  });
  const error = mutation.error?.message;
  const safeError = Object.values(copy.errors).some((message) => message === error)
    ? error
    : copy.errors.unexpected;
  const changeOpen = (next: boolean) => {
    if (mutation.isPending) {
      return;
    }
    if (!next) {
      form.reset();
      mutation.reset();
    }
    setOpen(next);
  };
  const submit = form.handleSubmit(async ({ email, recipientLocale }) => {
    try {
      const outcome = await mutation.mutateAsync({
        kind: 'create',
        organizationId,
        email,
        locale: recipientLocale,
      });
      if (outcome?.delivered === false) {
        toast.error(copy.deliveryFailed);
      } else {
        toast.success(copy.sent);
      }
      form.reset();
      setOpen(false);
    } catch {
      // The dialog stays open with the localized action error.
    }
  }, mutation.reset);

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <Button>
          <UserPlus data-icon="inline-start" aria-hidden="true" strokeWidth={1.5} />
          {copy.create}
        </Button>
      </DialogTrigger>
      <DialogContent ref={setContent} className="gap-0 data-open:animate-none! sm:max-w-[460px]">
        <DialogHeader data-dialog-item className="mb-4 pr-8">
          <DialogTitle>{copy.create}</DialogTitle>
          <DialogDescription>{copy.dialogDescription}</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            aria-label={copy.create}
            className="flex flex-col gap-4"
            noValidate
            onSubmit={submit}
          >
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem data-dialog-item>
                  <FormLabel>{copy.emailLabel}</FormLabel>
                  <InputGroup size="panel">
                    <FormControl>
                      <InputGroupInput
                        {...field}
                        type="email"
                        autoComplete="email"
                        maxLength={254}
                        required
                        disabled={mutation.isPending}
                      />
                    </FormControl>
                    <InputGroupAddon>
                      <Mail aria-hidden="true" strokeWidth={1.5} />
                    </InputGroupAddon>
                  </InputGroup>
                  <FormMessage formatError={() => copy.validation.email} />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="recipientLocale"
              render={({ field }) => (
                <FormItem data-dialog-item>
                  <FormLabel>{copy.localeLabel}</FormLabel>
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={mutation.isPending}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full" ref={field.ref}>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent position="popper">
                      {SUPPORTED_LOCALES.map((language) => (
                        <SelectItem key={language} value={language}>
                          {copy.languages[language]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage formatError={() => copy.errors.invalid} />
                </FormItem>
              )}
            />
            {error ? <StatusNotice tone="error" title={safeError} /> : null}
            <DialogFooter data-dialog-item>
              <Button
                type="button"
                variant="piece"
                size="lg"
                disabled={mutation.isPending}
                onClick={() => changeOpen(false)}
              >
                {organizationMessages[locale].form.cancel}
              </Button>
              <Button type="submit" size="lg" disabled={mutation.isPending}>
                <Send data-icon="inline-start" aria-hidden="true" strokeWidth={1.5} />
                {mutation.isPending ? copy.sending : copy.send}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
