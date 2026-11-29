import {
  PageHeader,
  PageHeaderDescription,
  PageHeaderTitle,
} from '@/components/dashboard/page-header';
import { getRequestLocale } from '@/lib/i18n/server';
import { CreateOrganizationForm } from './components/create-organization-form';
import { organizationMessages } from './messages';

/** Renders the organization creation page in the current project language. */
export default async function OrganizationsPage() {
  const locale = await getRequestLocale();
  const { page } = organizationMessages[locale];
  return (
    <>
      <PageHeader>
        <PageHeaderTitle>{page.title}</PageHeaderTitle>
        <PageHeaderDescription>{page.description}</PageHeaderDescription>
      </PageHeader>
      <CreateOrganizationForm key={locale} locale={locale} />
    </>
  );
}
