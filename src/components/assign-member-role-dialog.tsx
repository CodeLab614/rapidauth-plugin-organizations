'use client';

import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { getFormatters } from '@/components/formatters';
import { StatusNotice } from '@/components/status-notice';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useDialogMotion } from '@/hooks/use-dialog-motion';
import type { Locale } from '@/lib/i18n/locale';
import { changeableRole, type ChangeableMemberRole } from '../members/schema';
import type { ManagedMemberRow } from '../members/types';
import { organizationMessages } from '../messages';

// Role choices use the same enum as single and bulk membership commands.
const roleFormSchema = z.object({ role: changeableRole });

// The directory owns the selected memberships and performs the authorized mutation.
interface AssignMemberRoleDialogProps {
  locale: Locale;
  targets: readonly ManagedMemberRow[];
  isPending: boolean;
  error?: string;
  onCancel: () => void;
  onRestoreFocus: () => void;
  onSubmit: (role: ChangeableMemberRole) => Promise<void>;
}

/** Lets a manager choose and confirm one role for the selected memberships. */
export function AssignMemberRoleDialog({
  locale,
  targets,
  isPending,
  error,
  onCancel,
  onRestoreFocus,
  onSubmit,
}: AssignMemberRoleDialogProps) {
  const { members, workspace } = organizationMessages[locale];
  const copy = members.assignRole;
  const [content, setContent] = useState<HTMLDivElement | null>(null);
  useDialogMotion(content, true);

  const form = useForm<z.infer<typeof roleFormSchema>>({ resolver: zodResolver(roleFormSchema) });
  const role = useWatch({ control: form.control, name: 'role' });
  const [target] = targets;
  const description =
    targets.length === 1
      ? copy.single.replace('{name}', () => target.name || target.email)
      : copy.multiple.replace('{count}', getFormatters(locale).number(targets.length, 'integer'));

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !isPending) {
          onCancel();
        }
      }}
    >
      <DialogContent
        ref={setContent}
        className="gap-0 data-open:animate-none! sm:max-w-[460px]"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          onRestoreFocus();
        }}
      >
        <DialogHeader data-dialog-item className="mb-4 pr-8">
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(async (values) => {
              if (!isPending && targets.some((member) => member.role !== values.role)) {
                await onSubmit(values.role);
              }
            })}
          >
            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem data-dialog-item>
                  <FormLabel>{members.role}</FormLabel>
                  <Select
                    value={field.value ?? ''}
                    onValueChange={field.onChange}
                    disabled={isPending}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full" ref={field.ref}>
                        <SelectValue placeholder={copy.placeholder} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent position="popper">
                      {changeableRole.options.map((option) => (
                        <SelectItem
                          key={option}
                          value={option}
                          disabled={targets.every((member) => member.role === option)}
                        >
                          {workspace.roles[option]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            {error ? <StatusNotice tone="error" title={error} className="mt-3" /> : null}
            <DialogFooter data-dialog-item className="mt-5">
              <Button type="button" variant="piece" onClick={onCancel} disabled={isPending}>
                {members.cancel}
              </Button>
              <Button
                type="submit"
                disabled={isPending || !role || targets.every((member) => member.role === role)}
              >
                {isPending ? members.bulk.applying : copy.title}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
