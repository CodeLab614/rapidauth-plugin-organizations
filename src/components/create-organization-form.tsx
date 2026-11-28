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
import type { Locale } from '@/lib/i18n/locale';
import {
  createOrganizationAction,
  type CreateOrganizationResult,
} from '../actions/create-organization';
import { organizationMessages } from '../messages';
import { createOrganizationSchema, type CreateOrganizationFields } from '../organization-schema';

// Empty fields make the new organization details explicit.
const emptyFields: CreateOrganizationFields = { name: '', slug: '' };

/** Collects the organization name and identifier, then shows the server-confirmed result. */
export function CreateOrganizationForm({ locale }: { locale: Locale }) {
  const messages = organizationMessages[locale];
  const [result, setResult] = useState<CreateOrganizationResult | null>(null);
  const form = useForm<CreateOrganizationFields>({
    defaultValues: emptyFields,
    resolver: zodResolver(createOrganizationSchema(messages.validation)),
  });
  const { isSubmitting } = form.formState;

  const submit = async (fields: CreateOrganizationFields) => {
    setResult(null);
    try {
      const outcome = await createOrganizationAction(fields);
      setResult(outcome);
      if (outcome.response === 'success') {
        form.reset(emptyFields);
      }
    } catch {
      setResult({
        response: 'error',
        message: messages.errors.unexpected,
        data: null,
      });
    }
  };

  return (
    <Panel className="flex max-w-2xl flex-col gap-4">
      <PanelHeading title={messages.form.submit} />
      <Form {...form}>
        <form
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
