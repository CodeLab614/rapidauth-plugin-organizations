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
import { workspaceRoleSchema } from '../workspaces/schemas';
import type { ManagedMemberRow } from './types';

// Membership status is independent of the account's global status.
const membershipStatuses = ['active', 'suspended'] as const;

// The member directory declares one contract for the table, page and GET route.
export const membersListing = defineListing({
  search: { fields: ['name', 'email'], minLength: 1, maxLength: 100 },
  filters: [
    { key: 'role', values: workspaceRoleSchema.options, maxValues: 3 },
    { key: 'status', values: membershipStatuses, maxValues: 2 },
  ],
  sorts: [{ key: 'joined', default: { dir: 'asc', priority: 1 } }],
  maxSorts: 1,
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

/** Serializes the list query once for links, the cache key and selection scope. */
export function serializeMembersQuery(query: ListingQuery) {
  return serializeListingQuery(new URLSearchParams(), query, membersListing).toString();
}

/** Connects the authenticated organization directory to the cursor hook. */
export function membersQueryOptions(
  userId: string,
  organizationId: string,
  query: ListingQuery = membersQuery,
) {
  const serialized = serializeMembersQuery(query);
  return infiniteQueryOptions({
    queryKey: [...membersKey(userId, organizationId), serialized],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) => {
      const params = new URLSearchParams(serialized);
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
