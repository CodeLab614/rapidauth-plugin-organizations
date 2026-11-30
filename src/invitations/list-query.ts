import { infiniteQueryOptions } from '@tanstack/react-query';
import { fetchListPage } from '@/helpers/lists/fetch-list-page';
import {
  defineListing,
  LISTING_PAGE_LIMITS,
  listingQueryDefaults,
  serializeListingQuery,
} from '@/helpers/lists/listing';
import type { ListingPage, ListingQuery } from '@/helpers/lists/listing';
import { nextCursorParam } from '@/helpers/next-cursor-param';
import type { InvitationRow } from './types';

// The visible status describes whether a pending link is still usable.
const invitationStatuses = ['pending', 'expired'] as const;

// One list contract defines the controls, GET parameters and initial order.
export const invitationsListing = defineListing({
  search: { fields: ['email'], minLength: 1, maxLength: 254 },
  filters: [{ key: 'status', values: invitationStatuses, maxValues: 1 }],
  sorts: [{ key: 'sent', default: { dir: 'asc', priority: 1 } }],
  maxSorts: 1,
  page: LISTING_PAGE_LIMITS,
});

// The query state used for the hydrated and subsequent slices.
export const invitationsQuery = listingQueryDefaults(invitationsListing);

// The response deliberately excludes acceptance URLs and account metadata.
export type InvitationsPage = ListingPage<InvitationRow>;

/** Namespaces invitation rows by both the organization and the viewing account. */
export function invitationsKey(userId: string, organizationId: string) {
  return ['organizations', 'invitations', userId, organizationId] as const;
}

/** Requests cursor slices from the authenticated organization-scoped endpoint. */
export function invitationsQueryOptions(
  userId: string,
  organizationId: string,
  query: ListingQuery = invitationsQuery,
) {
  const serialized = serializeListingQuery(
    new URLSearchParams(),
    query,
    invitationsListing,
  ).toString();
  return infiniteQueryOptions({
    queryKey: [...invitationsKey(userId, organizationId), serialized],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) => {
      const params = new URLSearchParams(serialized);
      if (pageParam) {
        params.set('cursor', pageParam);
      }
      return fetchListPage<InvitationsPage>(
        `/api/extensions/organizations/invitations/${encodeURIComponent(organizationId)}?${params}`,
        signal,
      );
    },
    getNextPageParam: nextCursorParam,
  });
}
