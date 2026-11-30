import type {
  DashboardWorkspaceContribution,
  DashboardWorkspaceNavigationItem,
} from '@/lib/plugins/dashboard-workspace-types';
import { WorkspaceSwitcher } from './components/workspace-switcher';
import { canManageInvitations } from './invitations/access';
import { organizationMessages } from './messages';
import { readWorkspaceSelection } from './workspaces/read-selection';
import { workspaceHome, workspaceSection } from './workspaces/workspace-routes';

/** Lets the host mount the signed-in account's workspace picker and authorized navigation. */
const resolveDashboardWorkspace: DashboardWorkspaceContribution = async ({
  userId,
  sessionId,
  locale,
}) => {
  const { eligible, active, unavailable } = await readWorkspaceSelection(userId, sessionId);
  if (!eligible) {
    return null;
  }

  const picker = (
    <WorkspaceSwitcher locale={locale} userId={userId} active={active} unavailable={unavailable} />
  );
  if (!active) {
    return { picker, active: null };
  }

  const { workspace, members, invitations } = organizationMessages[locale];
  const navigation: DashboardWorkspaceNavigationItem[] = [
    { title: workspace.home, href: workspaceHome, icon: 'layout' },
  ];
  if (canManageInvitations(active.role)) {
    navigation.push(
      { title: members.title, href: workspaceSection('members', active.id), icon: 'users' },
      { title: invitations.title, href: workspaceSection('invitations', active.id), icon: 'mail' },
    );
  }
  navigation.push({
    title: workspace.settings,
    href: workspaceSection('settings', active.id),
    icon: 'settings',
  });
  return { picker, active: { homeHref: workspaceHome, navigation } };
};

export default resolveDashboardWorkspace;
