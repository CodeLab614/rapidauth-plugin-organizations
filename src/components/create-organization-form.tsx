'use client';

import { useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { useActionMutation } from '@/hooks/use-action-mutation';
import type { Locale } from '@/lib/i18n/locale';
import { Building2, Link2 } from 'lucide-react';
import { createOrganizationAction } from '../actions/create-organization';
import { organizationMessages } from '../messages';
import { createOrganizationSchema, type CreateOrganizationFields } from '../organization-schema';
import { membershipsQueryKey } from '../workspaces/memberships-query';
import { suggestOrganizationSlug } from '../workspaces/suggest-organization-slug';

// The dialog sends only the name and identifier entered by the user.
const emptyFields: CreateOrganizationFields = { name: '', slug: '' };

// The sidebar dialog handles focus and success feedback after submission.
interface CreateOrganizationFormProps {
  locale: Locale;
  userId: string;
  onCancel: () => void;
  onCreated: () => void;
}

/** Collects the name and identifier and keeps validation or mutation feedback in the dialog. */
export function CreateOrganizationForm({
  locale,
  userId,
  onCancel,
  onCreated,
}: CreateOrganizationFormProps) {
  const messages = organizationMessages[locale];
  const slugEdited = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<CreateOrganizationFields>({
    defaultValues: emptyFields,
    resolver: zodResolver(createOrganizationSchema(messages.validation)),
  });
  const { isSubmitting } = form.formState;
  const create = useActionMutation(createOrganizationAction, {
    invalidates: () => [membershipsQueryKey(userId)],
  });

  const submit = async (fields: CreateOrganizationFields) => {
    setError(null);
    try {
      const data = await create.mutateAsync(fields);
      if (data) {
        onCreated();
      }
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : null;
      const localized = Object.values(messages.errors).some((entry) => entry === message);
      setError(message && localized ? message : messages.errors.unexpected);
    }
  };

  return (
    <Form {...form}>
      <form
        aria-label={messages.form.submit}
        onSubmit={form.handleSubmit(submit, () => setError(null))}
        noValidate
        className="flex flex-col gap-4"
      >
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem data-dialog-item className="flex flex-col gap-[7px] space-y-0">
              <FormLabel className="text-[13px] font-normal text-muted-foreground">
                {messages.form.name}
              </FormLabel>
              <InputGroup size="panel">
                <InputGroupAddon>
                  <Building2 aria-hidden="true" strokeWidth={1.5} />
                </InputGroupAddon>
                <FormControl>
                  <InputGroupInput
                    {...field}
                    required
                    maxLength={80}
                    disabled={isSubmitting}
                    autoComplete="organization"
                    onChange={(event) => {
                      field.onChange(event);
                      if (!slugEdited.current) {
                        form.setValue('slug', suggestOrganizationSlug(event.target.value));
                      }
                    }}
                  />
                </FormControl>
              </InputGroup>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="slug"
          render={({ field }) => (
            <FormItem data-dialog-item className="flex flex-col gap-[7px] space-y-0">
              <FormLabel className="text-[13px] font-normal text-muted-foreground">
                {messages.form.slug}
              </FormLabel>
              <InputGroup size="panel">
                <InputGroupAddon>
                  <Link2 aria-hidden="true" strokeWidth={1.5} />
                </InputGroupAddon>
                <FormControl>
                  <InputGroupInput
                    {...field}
                    required
                    maxLength={64}
                    disabled={isSubmitting}
                    autoCapitalize="none"
                    spellCheck={false}
                    onChange={(event) => {
                      slugEdited.current = true;
                      field.onChange(event);
                    }}
                  />
                </FormControl>
              </InputGroup>
              <FormDescription>{messages.form.urlHelp}</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <DialogFooter data-dialog-item className="pt-2">
          <Button
            type="button"
            variant="piece"
            size="lg"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            {messages.form.cancel}
          </Button>
          <Button type="submit" size="lg" disabled={isSubmitting}>
            {isSubmitting ? messages.form.submitting : messages.form.submit}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
