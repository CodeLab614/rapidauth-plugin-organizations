'use client';

import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Panel } from '@/components/panel';
import { PanelHeading } from '@/components/panel-heading';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useActionMutation } from '@/hooks/use-action-mutation';
import type { Locale } from '@/lib/i18n/locale';
import {
  createOrganizationAction,
  type CreateOrganizationResult,
} from '../actions/create-organization';
import { organizationMessages } from '../messages';
import { membershipsQueryKey } from '../workspaces/memberships-query';
import { createOrganizationSchema, type CreateOrganizationFields } from '../organization-schema';

// Empty fields make the new organization details explicit.
const emptyFields: CreateOrganizationFields = { name: '', slug: '' };

/** Collects the organization name and identifier, then shows the server-confirmed result. */
export function CreateOrganizationForm({ locale, userId }: { locale: Locale; userId: string }) {
  const messages = organizationMessages[locale];
  const [result, setResult] = useState<CreateOrganizationResult | null>(null);
  const form = useForm<CreateOrganizationFields>({
    defaultValues: emptyFields,
    resolver: zodResolver(createOrganizationSchema(messages.validation)),
  });
  const { isSubmitting } = form.formState;
  const create = useActionMutation(createOrganizationAction, {
    invalidates: () => [membershipsQueryKey(userId)],
  });

  const submit = async (fields: CreateOrganizationFields) => {
    setResult(null);
    try {
      const data = await create.mutateAsync(fields);
      if (data) {
        setResult({ response: 'success', message: messages.form.success, data });
        form.reset(emptyFields);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : null;
      const localized = Object.values(messages.errors).some((entry) => entry === message);
      setResult({
        response: 'error',
        message: message && localized ? message : messages.errors.unexpected,
        data: null,
      });
    }
  };

  return (
    <Panel className="flex max-w-2xl flex-col gap-4">
      <PanelHeading title={messages.form.submit} />
      <Form {...form}>
        <form
          aria-label={messages.form.submit}
          onSubmit={form.handleSubmit(submit, () => setResult(null))}
          noValidate
          className="flex flex-col gap-4"
        >
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{messages.form.name}</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    required
                    maxLength={80}
                    disabled={isSubmitting}
                    autoComplete="organization"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="slug"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{messages.form.slug}</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    required
                    maxLength={64}
                    disabled={isSubmitting}
                    autoCapitalize="none"
                    spellCheck={false}
                  />
                </FormControl>
                <FormDescription>{messages.form.slugDescription}</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          {result?.response === 'error' && (
            <p role="alert" className="text-sm text-destructive">
              {result.message}
            </p>
          )}
          <Button type="submit" className="self-start" disabled={isSubmitting}>
            {isSubmitting ? messages.form.submitting : messages.form.submit}
          </Button>
        </form>
      </Form>
      {result?.response === 'success' && (
        <div role="status" className="flex flex-col gap-1 text-sm">
          <p>{result.message}</p>
          <p className="font-medium">{result.data.name}</p>
          <p className="text-muted-foreground">{result.data.slug}</p>
        </div>
      )}
    </Panel>
  );
}
