'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronsUpDown, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useSidebar } from '@/components/ui/sidebar';
import { Skeleton } from '@/components/ui/skeleton';
import { useActionMutation } from '@/hooks/use-action-mutation';
import { useCursorQuery } from '@/hooks/use-cursor-query';
import type { Locale } from '@/lib/i18n/locale';
import { changeWorkspaceAction, resetUnavailableWorkspaceAction } from '../actions/workspace';
import { organizationMessages } from '../messages';
import { membershipsQueryOptions } from '../workspaces/memberships-query';
import type { WorkspaceSummary } from '../workspaces/types';
import { workspaceHome } from '../workspaces/workspace-routes';
import { CreateOrganizationDialog } from './create-organization-dialog';
import { WorkspaceMark } from './workspace-mark';

// The dashboard resolves the current workspace before it mounts the picker.
interface WorkspaceSwitcherProps {
  locale: Locale;
  userId: string;
  active: WorkspaceSummary | null;
  unavailable: boolean;
}

// A prefixed radio value keeps personal space distinct from any organization ID.
const organizationPrefix = 'organization:';

// The stable radio value for the personal workspace.
const personalWorkspace = 'personal';

/** Displays the active workspace and opens the sidebar's membership and creation controls. */
export function WorkspaceSwitcher({ locale, userId, active, unavailable }: WorkspaceSwitcherProps) {
  const [open, setOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [isSwitching, startSwitch] = useTransition();
  const trigger = useRef<HTMLButtonElement>(null);
  const openingCreate = useRef(false);
  const router = useRouter();
  const { state, isMobile, setOpenMobile } = useSidebar();
  const { workspace, form, navigation } = organizationMessages[locale];
  const title = active?.name ?? workspace.personal;
  const description = active ? workspace.roles[active.role] : workspace.personalSummary;
  const list = useCursorQuery(
    { ...membershipsQueryOptions(userId), enabled: open, staleTime: 15_000 },
    (page) => page.rows,
  );
  const selection = useActionMutation(changeWorkspaceAction, {
    invalidates: () => [],
  });

  useEffect(() => {
    if (unavailable) {
      // The already-unavailable workspace can never become active from this cleanup.
      void resetUnavailableWorkspaceAction().catch(() => {});
    }
  }, [unavailable]);

  const change = (value: string) => {
    const organizationId =
      value === personalWorkspace ? null : value.slice(organizationPrefix.length);
    if (isSwitching || organizationId === (active?.id ?? null)) {
      return;
    }
    startSwitch(async () => {
      try {
        await selection.mutateAsync({ organizationId });
        if (isMobile) {
          setOpenMobile(false);
        }
        startSwitch(() => {
          router.replace(organizationId ? workspaceHome : '/dashboard');
          router.refresh();
        });
      } catch {
        toast.error(workspace.errors.changeFailed);
        list.reload();
        router.refresh();
      }
    });
  };

  return (
    <div className="relative mt-5 shrink-0">
      <DropdownMenu
        open={open}
        onOpenChange={(nextOpen) => {
          if (!nextOpen || !isSwitching) {
            setOpen(nextOpen);
          }
        }}
        modal={false}
      >
        <DropdownMenuTrigger asChild>
          <Button
            ref={trigger}
            aria-label={`${workspace.select}: ${title}`}
            aria-busy={isSwitching || undefined}
            aria-disabled={isSwitching || undefined}
            variant="piece"
            className="h-[52px] w-full justify-start gap-2.5 rounded-[13px] px-2 text-left [&[aria-busy=true]>*]:invisible [[data-sidebar-collapsed=true]:not([data-sidebar-anim])_&]:h-12 [[data-sidebar-collapsed=true]:not([data-sidebar-anim])_&]:w-12"
          >
            <WorkspaceMark name={active?.name} />
            <span
              data-sidebar-fade=""
              className="min-w-0 flex-1 [[data-sidebar-collapsed=true]:not([data-sidebar-anim])_&]:hidden"
            >
              <span className="block truncate text-[13px] leading-[18px]">{title}</span>
              <span className="block truncate text-xs font-normal leading-4 text-muted-foreground">
                {description}
              </span>
            </span>
            <ChevronsUpDown
              data-sidebar-fade=""
              strokeWidth={1.5}
              aria-hidden="true"
              className="ml-auto text-muted-foreground [[data-sidebar-collapsed=true]:not([data-sidebar-anim])_&]:hidden"
            />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          side={state === 'collapsed' && !isMobile ? 'right' : 'bottom'}
          sideOffset={8}
          collisionPadding={12}
          onCloseAutoFocus={(event) => {
            if (openingCreate.current) {
              event.preventDefault();
              openingCreate.current = false;
            }
          }}
          className="w-(--radix-dropdown-menu-trigger-width) min-w-[232px]"
        >
          <DropdownMenuRadioGroup
            value={active ? organizationPrefix + active.id : personalWorkspace}
            onValueChange={change}
          >
            <DropdownMenuRadioItem
              value={personalWorkspace}
              className="min-h-11 gap-2.5 rounded-[9px]"
            >
              <WorkspaceMark />
              <span>{workspace.personal}</span>
            </DropdownMenuRadioItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="px-2.5 text-xs text-muted-foreground">
              {navigation.title}
            </DropdownMenuLabel>
            {list.status !== 'error' &&
              list.rows.map((row) => (
                <DropdownMenuRadioItem
                  key={row.id}
                  value={organizationPrefix + row.id}
                  className="min-h-11 gap-2.5 rounded-[9px]"
                >
                  <WorkspaceMark name={row.name} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{row.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {workspace.roles[row.role]}
                    </span>
                  </span>
                </DropdownMenuRadioItem>
              ))}
          </DropdownMenuRadioGroup>
          <DropdownMenuGroup>
            {list.status === 'idle' && list.rows.length === 0 ? (
              <DropdownMenuLabel className="font-normal text-muted-foreground">
                {workspace.empty}
              </DropdownMenuLabel>
            ) : null}
            {list.status === 'loading' && list.rows.length === 0 ? (
              <DropdownMenuLabel className="font-normal text-muted-foreground">
                {workspace.loading}
              </DropdownMenuLabel>
            ) : null}
            {list.status === 'error' ? (
              <DropdownMenuItem
                onSelect={(event) => {
                  event.preventDefault();
                  list.reload();
                }}
              >
                {workspace.retry}
              </DropdownMenuItem>
            ) : null}
            {list.hasMore ? (
              <DropdownMenuItem
                onSelect={(event) => {
                  event.preventDefault();
                  list.loadMore();
                }}
              >
                {workspace.loadMore}
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem
              onSelect={() => {
                openingCreate.current = true;
                setCreateOpen(true);
              }}
            >
              <Plus strokeWidth={1.6} />
              {form.submit}
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      {isSwitching ? (
        <div
          role="status"
          aria-label={workspace.switching}
          className="pointer-events-none absolute inset-0 flex items-center gap-2.5 px-2"
        >
          <Skeleton className="size-8 shrink-0 rounded-xl" aria-hidden="true" />
          <div
            data-sidebar-fade=""
            className="flex min-w-0 flex-1 flex-col gap-1.5 [[data-sidebar-collapsed=true]:not([data-sidebar-anim])_&]:hidden"
            aria-hidden="true"
          >
            <Skeleton className="h-3 w-24 max-w-full" />
            <Skeleton className="h-2.5 w-16 max-w-full" />
          </div>
        </div>
      ) : null}
      <CreateOrganizationDialog
        locale={locale}
        userId={userId}
        open={createOpen}
        onOpenChange={setCreateOpen}
        trigger={trigger}
      />
    </div>
  );
}
