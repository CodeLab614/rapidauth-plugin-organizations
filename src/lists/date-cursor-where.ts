import { keysetAfterWhere, type KeysetValue } from '@/helpers/lists/cursor';

/** Matches records strictly after a date and ID in the selected direction. */
export function dateCursorWhere(
  position: readonly KeysetValue[] | null,
  direction: 'asc' | 'desc',
) {
  if (!position || direction === 'desc') {
    return keysetAfterWhere(position);
  }
  const createdAt = new Date(position[0] as string);
  return {
    OR: [{ createdAt: { gt: createdAt } }, { createdAt, id: { gt: position[1] as string } }],
  };
}
