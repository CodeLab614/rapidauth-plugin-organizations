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
import type { ManagedMemberRow } from './types';

// The member directory has a fixed cursor order.
export const membersListing = defineListing({
  filters: [],
  sorts: [],
  maxSorts: 0,
  page: LISTING_PAGE_LIMITS,
});

// The hydrated and requested list use the same defaults.
export const membersQuery = listingQueryDefaults(membersListing);

// The manager response contains only row data.
export type MembersPage = ListingPage<ManagedMemberRow>;

/** Isolates membership rows by both organization and authenticated account. */
export function membersKey(userId: string, organizationId: string) {
  return ['organizations', 'members', userId, organizationId] as const;
}

/** Connects the authenticated organization directory to the cursor hook. */
export function membersQueryOptions(userId: string, organizationId: string) {
  return infiniteQueryOptions({
    queryKey: membersKey(userId, organizationId),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) => {
      const params = serializeListingQuery(new URLSearchParams(), membersQuery, membersListing);
      if (pageParam) {
        params.set('cursor', pageParam);
      }
      return fetchListPage<MembersPage>(
        `/api/extensions/organizations/members/${encodeURIComponent(organizationId)}?${params}`,
        signal,
      );
    },
    getNextPageParam: nextCursorParam,
  });
}
