'use client';

import { useState, type RefObject } from 'react';
import { Building2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useDialogMotion } from '@/hooks/use-dialog-motion';
import type { Locale } from '@/lib/i18n/locale';
import { CreateOrganizationForm } from './create-organization-form';
import { organizationMessages } from '../messages';

// The sidebar owns the dialog state and the button to refocus on dismissal.
interface CreateOrganizationDialogProps {
  locale: Locale;
  userId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: RefObject<HTMLButtonElement | null>;
}

/** Opens the real creation form over the current workspace. */
export function CreateOrganizationDialog({
  locale,
  userId,
  open,
  onOpenChange,
  trigger,
}: CreateOrganizationDialogProps) {
  const { form } = organizationMessages[locale];
  const [content, setContent] = useState<HTMLDivElement | null>(null);
  useDialogMotion(content, open);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        ref={setContent}
        className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto data-open:animate-none! sm:max-w-[460px]"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          trigger.current?.focus();
        }}
      >
        <DialogHeader
          data-dialog-item
          className="mb-[18px] flex-row items-start gap-3.5 pr-7 text-left"
        >
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-piece">
            <Building2 className="size-5 text-muted-foreground" strokeWidth={1.55} aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <DialogTitle className="text-[17px] font-medium">{form.submit}</DialogTitle>
            <DialogDescription className="mt-1.5 text-[13.5px] leading-normal">
              {form.dialogDescription}
            </DialogDescription>
          </div>
        </DialogHeader>
        <CreateOrganizationForm
          locale={locale}
          userId={userId}
          onCancel={() => onOpenChange(false)}
          onCreated={() => {
            onOpenChange(false);
            toast.success(form.success);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
