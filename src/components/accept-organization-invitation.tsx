'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import type { Locale } from '@/lib/i18n/locale';
import { acceptOrganizationInvitationAction } from '../actions/accept-invitation';
import type { InvitationResult } from '../invitations/types';
import { organizationMessages } from '../messages';

// The public entry point only passes the opaque ID and presentation locale.
interface AcceptOrganizationInvitationProps {
  invitationId: string;
  locale: Locale;
}

/** Submits the explicit acceptance and shows a link to the newly joined workspace. */
export function AcceptOrganizationInvitation({
  invitationId,
  locale,
}: AcceptOrganizationInvitationProps) {
  const copy = organizationMessages[locale].invitations;
  const [result, setResult] = useState<InvitationResult | null>(null);
  const [pending, startTransition] = useTransition();
  const accept = () => {
    startTransition(async () => {
      try {
        setResult(await acceptOrganizationInvitationAction(invitationId));
      } catch {
        setResult({ response: 'error', message: copy.errors.unexpected, data: null });
      }
    });
  };
  if (result?.response === 'success') {
    return (
      <>
        <p role="status" className="text-sm">
          {result.message}
        </p>
        <Button asChild>
          <Link href="/dashboard/extensions/organizations">{copy.dashboard}</Link>
        </Button>
      </>
    );
  }
  return (
    <>
      {result?.response === 'error' ? (
        <p role="alert" className="text-sm text-destructive">
          {result.message}
        </p>
      ) : null}
      <Button type="button" onClick={accept} disabled={pending}>
        {pending ? copy.accepting : copy.accept}
      </Button>
    </>
  );
}
