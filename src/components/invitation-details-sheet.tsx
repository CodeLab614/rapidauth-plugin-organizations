'use client';

import { useState } from 'react';
import { Mail, RotateCw, XCircle } from 'lucide-react';
import { ConfirmDialog } from '@/components/dashboard/confirm-dialog';
import { getFormatters } from '@/components/formatters';
import { Panel } from '@/components/panel';
import { StatusBadge } from '@/components/status-badge';
import { StatusNotice } from '@/components/status-notice';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useSheetMotion } from '@/hooks/use-sheet-motion';
import type { Locale } from '@/lib/i18n/locale';
import type { InvitationRow } from '../invitations/types';
import { organizationMessages } from '../messages';

// The list owns the selected invitation and dispatches its mutations.
interface InvitationDetailsSheetProps {
  row: InvitationRow;
  locale: Locale;
  pending: boolean;
  error?: string;
  onClose: () => void;
  onResend: () => Promise<void>;
  onCancelInvitation: () => Promise<void>;
}

/** Shows the invitation's dates and lets the manager resend or cancel it. */
export function InvitationDetailsSheet({
  row,
  locale,
  pending,
  error,
  onClose,
  onResend,
  onCancelInvitation,
}: InvitationDetailsSheetProps) {
  const copy = organizationMessages[locale].invitations;
  const format = getFormatters(locale);
  const [content, setContent] = useState<HTMLDivElement | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  useSheetMotion(content, row.id);

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open && !pending) {
          onClose();
        }
      }}
    >
      <SheetContent
        ref={setContent}
        side="right"
        className="gap-0 data-open:animate-none! sm:max-w-[440px]"
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        <SheetHeader data-sheet-block className="px-[22px] pt-[22px] pb-4 pr-12">
          <SheetTitle>{copy.details}</SheetTitle>
          <SheetDescription className="flex items-start gap-2 break-all">
            <Mail className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {row.email}
          </SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-[22px]">
          <Panel data-sheet-block className="bg-piece">
            <dl className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <dt className="text-sm text-muted-foreground">{copy.statusLabel}</dt>
                <dd>
                  <StatusBadge
                    variant="dot"
                    tone={row.expired ? 'warning' : 'info'}
                    label={row.expired ? copy.expired : copy.awaiting}
                  />
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <dt className="text-sm text-muted-foreground">{copy.sentAt}</dt>
                <dd>
                  <time dateTime={row.createdAt}>
                    {format.date(new Date(row.createdAt), 'dayMonthYear', { timeZone: 'UTC' })}
                  </time>
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <dt className="text-sm text-muted-foreground">{copy.expiresAt}</dt>
                <dd>
                  <time dateTime={row.expiresAt}>
                    {format.date(new Date(row.expiresAt), 'dayMonthYear', { timeZone: 'UTC' })}
                  </time>
                </dd>
              </div>
            </dl>
          </Panel>
          {error ? <StatusNotice tone="error" title={error} /> : null}
        </div>
        <SheetFooter data-sheet-block className="px-[22px] py-[22px] sm:flex-row sm:flex-wrap">
          <Button variant="destructive" disabled={pending} onClick={() => setConfirmOpen(true)}>
            <XCircle aria-hidden="true" data-icon="inline-start" />
            {copy.cancel}
          </Button>
          <Button disabled={pending} onClick={onResend}>
            <RotateCw aria-hidden="true" data-icon="inline-start" />
            {pending ? copy.sending : copy.resend}
          </Button>
        </SheetFooter>
        <ConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          title={copy.cancelTitle}
          description={copy.cancelDescription}
          confirmLabel={copy.cancelButton}
          cancelLabel={copy.keepButton}
          tone="danger"
          onConfirm={onCancelInvitation}
        />
      </SheetContent>
    </Sheet>
  );
}
