'use client';

import { UserRound } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

/** Gives personal and organization workspaces a stable, text-safe mark. */
export function WorkspaceMark({ name, large }: { name?: string; large?: boolean }) {
  const initials = name
    ?.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join('')
    .toUpperCase();
  return (
    <Avatar
      aria-hidden="true"
      className={cn('rounded-xl after:hidden', large ? 'size-14' : 'size-8')}
    >
      <AvatarFallback
        className={cn(
          'rounded-[inherit] font-medium tracking-tight',
          name ? 'bg-primary text-primary-foreground!' : 'bg-muted text-foreground!',
          large ? 'text-lg' : 'text-xs',
        )}
      >
        {name ? initials : <UserRound className="size-4 text-foreground!" strokeWidth={1.65} />}
      </AvatarFallback>
    </Avatar>
  );
}
