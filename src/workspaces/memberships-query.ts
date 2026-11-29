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
import type { WorkspaceSummary } from './types';

// A fixed order and first-page size are shared by the server and membership picker.
export const membershipsListing = defineListing({
  filters: [],
  sorts: [],
  maxSorts: 0,
  page: LISTING_PAGE_LIMITS,
});

// The picker has no query controls.
export const membershipsQuery = listingQueryDefaults(membershipsListing);

// The route returns the organization's summary for each membership.
export type MembershipsPage = ListingPage<WorkspaceSummary>;

/** Keeps the account's workspace directory separate from other accounts. */
export function membershipsQueryKey(userId: string) {
  return ['organizations', 'memberships', userId] as const;
}

/** Connects the membership directory's cursor pages to its authenticated endpoint. */
export function membershipsQueryOptions(userId: string) {
  return infiniteQueryOptions({
    queryKey: membershipsQueryKey(userId),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) => {
      const params = serializeListingQuery(
        new URLSearchParams(),
        membershipsQuery,
        membershipsListing,
      );
      if (pageParam) {
        params.set('cursor', pageParam);
      }
      return fetchListPage<MembershipsPage>(
        `/api/extensions/organizations/memberships?${params}`,
        signal,
      );
    },
    getNextPageParam: nextCursorParam,
  });
}
