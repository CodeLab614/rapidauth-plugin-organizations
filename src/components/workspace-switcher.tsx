'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Content, ContentBody } from '@/components/content';
import { DataList } from '@/components/data-list';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { useActionMutation } from '@/hooks/use-action-mutation';
import { ListRequestError } from '@/helpers/lists/fetch-list-page';
import { useCursorQuery } from '@/hooks/use-cursor-query';
import type { Locale } from '@/lib/i18n/locale';
import { changeWorkspaceAction, resetUnavailableWorkspaceAction } from '../actions/workspace';
import { organizationMessages } from '../messages';
import {
  membershipsListing,
  membershipsQuery,
  membershipsQueryOptions,
} from '../workspaces/memberships-query';

// The selector belongs to the signed-in account and shows its confirmed selection.
interface WorkspaceSwitcherProps {
  locale: Locale;
  userId: string;
  activeId: string | null;
  resetSelection?: boolean;
}

/** Opens the cursor-backed selector and persists the chosen workspace through a server action. */
export function WorkspaceSwitcher({
  locale,
  userId,
  activeId,
  resetSelection,
}: WorkspaceSwitcherProps) {
  const copy = organizationMessages[locale];
  const { workspace } = copy;
  const [open, setOpen] = useState(false);
  const hasOpened = useRef(false);
  const router = useRouter();
  const selection = useActionMutation(changeWorkspaceAction, {
    invalidates: () => [],
    refresh: true,
  });
  const list = useCursorQuery(membershipsQueryOptions(userId), (page) => page.rows);

  useEffect(() => {
    if (resetSelection) {
      // The panel already displays personal space even if this request needs a retry.
      resetUnavailableWorkspaceAction().catch(() => {});
    }
  }, [resetSelection]);

  const select = (organizationId: string | null) => {
    if (selection.isPending || (organizationId !== null && organizationId === activeId)) {
      return;
    }
    selection.mutate(
      { organizationId },
      {
        onSuccess: () => setOpen(false),
        onError: () => {
          list.reload();
          router.refresh();
        },
      },
    );
  };
  const error = selection.error?.message;
  const safeError =
    error && Object.values(workspace.errors).some((message) => message === error)
      ? error
      : workspace.errors.changeFailed;

  const accessDenied =
    list.error instanceof ListRequestError && [401, 403].includes(list.error.status);

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (next) {
          selection.reset();
          if (hasOpened.current) {
            list.reload();
          }
          hasOpened.current = true;
        }
        setOpen(next);
      }}
    >
      <SheetTrigger asChild>
        <Button variant="piece">{workspace.select}</Button>
      </SheetTrigger>
      <SheetContent className="overflow-hidden">
        <SheetHeader>
          <SheetTitle>{workspace.select}</SheetTitle>
          <SheetDescription>{workspace.help}</SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-3 pb-4">
          <div className="px-5">
            <Button
              variant="piece"
              className="w-full justify-between"
              aria-pressed={activeId === null}
              disabled={selection.isPending}
              onClick={() => select(null)}
            >
              <span>{workspace.personal}</span>
              {activeId === null ? (
                <span className="text-muted-foreground">{workspace.current}</span>
              ) : null}
            </Button>
          </div>
          {error ? (
            <p role="alert" className="px-5 text-sm text-destructive">
              {safeError}
            </p>
          ) : null}
          <Content
            definition={membershipsListing}
            query={membershipsQuery}
            onQueryChange={() => {}}
            status={list.status}
            fill
          >
            <ContentBody className="min-h-0">
              <DataList
                items={accessDenied ? [] : list.rows}
                getKey={(row) => row.id}
                estimateSize={48}
                label={workspace.organizations}
                status={list.status}
                hasMore={!accessDenied && list.hasMore}
                onEndReached={list.loadMore}
                onRetry={list.reload}
                messages={{ empty: workspace.empty }}
                className="min-h-0 flex-1"
                rowClassName="px-5"
                renderRow={(row) => (
                  <Button
                    variant="ghost"
                    className="h-12 w-full justify-between gap-3"
                    aria-pressed={row.id === activeId}
                    disabled={selection.isPending}
                    onClick={() => select(row.id)}
                  >
                    <span className="truncate">{row.name}</span>
                    <span className="shrink-0 text-muted-foreground">
                      {row.id === activeId ? workspace.current : workspace.roles[row.role]}
                    </span>
                  </Button>
                )}
              />
            </ContentBody>
          </Content>
        </div>
      </SheetContent>
    </Sheet>
  );
}
