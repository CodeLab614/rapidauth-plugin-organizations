// The installation mounts the Organizations overview at this dashboard entry point.
export const workspaceHome = '/dashboard/extensions/organizations';

/** Builds the address for a view that belongs to a specific organization. */
export function workspaceSection(section: 'members' | 'invitations' | 'settings', id: string) {
  return `${workspaceHome}/${section}/${encodeURIComponent(id)}`;
}
