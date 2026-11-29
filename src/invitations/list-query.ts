import { infiniteQueryOptions } from '@tanstack/react-query';
import { fetchListPage } from '@/helpers/lists/fetch-list-page';
import {
  defineListing,
  LISTING_PAGE_LIMITS,
  listingQueryDefaults,
  serializeListingQuery,
} from '@/helpers/lists/listing';
import type { ListingPage } from '@/helpers/lists/listing';
import { nextCursorParam } from '@/helpers/next-cursor-param';
import type { InvitationRow } from './types';

// The pending invitation directory has a fixed order and no query controls.
export const invitationsListing = defineListing({
  filters: [],
  sorts: [],
  maxSorts: 0,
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
export function invitationsQueryOptions(userId: string, organizationId: string) {
  return infiniteQueryOptions({
    queryKey: invitationsKey(userId, organizationId),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) => {
      const params = serializeListingQuery(
        new URLSearchParams(),
        invitationsQuery,
        invitationsListing,
      );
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
