import { Body, Button, Container, Head, Heading, Html, Link, Preview, Text } from 'react-email';
import { organizationMessages } from '../messages';
import type { InvitationMail } from './types';

// The rendered message uses the recipient's language and a configured-host URL.
interface InvitationEmailProps {
  invitation: InvitationMail;
  href: string;
}

/** Renders copy that works for both new and existing account holders. */
export function OrganizationInvitationEmail({ invitation, href }: InvitationEmailProps) {
  const { email } = organizationMessages[invitation.locale].invitations;
  const heading = email.subject.replace('{organization}', () => invitation.organization);
  return (
    <Html lang={invitation.locale}>
      <Head />
      <Preview>{heading}</Preview>
      <Body style={{ backgroundColor: '#f5f5f5', fontFamily: 'Arial, sans-serif', padding: 24 }}>
        <Container style={{ backgroundColor: '#fff', color: '#171717', padding: 24 }}>
          <Heading as="h1" style={{ fontSize: 24 }}>
            {heading}
          </Heading>
          <Text>{email.instructions}</Text>
          <Button
            href={href}
            style={{
              padding: '12px 18px',
              backgroundColor: '#171717',
              color: '#fff',
              borderRadius: 8,
            }}
          >
            {email.open}
          </Button>
          <Text>{email.expiration}</Text>
          <Link href={href}>{email.fallback}</Link>
        </Container>
      </Body>
    </Html>
  );
}
