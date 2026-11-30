import type { Locale } from '@/lib/i18n/locale';

// Receipt state is distinct from the persisted invitation.
export interface InvitationOutcome {
  organizationId: string;
  delivered?: boolean;
}

// A server action returns localized feedback and a minimal result.
export type InvitationResult =
  | { response: 'success'; message: string; data: InvitationOutcome }
  | { response: 'error'; message: string; data: null };

// A panel row never includes an acceptance URL.
export interface InvitationRow {
  id: string;
  email: string;
  createdAt: string;
  expiresAt: string;
  expired: boolean;
}

// The committed fields needed for delivery.
export interface InvitationMail {
  id: string;
  organization: string;
  email: string;
  locale: Locale;
}
