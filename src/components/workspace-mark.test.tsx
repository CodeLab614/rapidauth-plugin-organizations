import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { WorkspaceMark } from './workspace-mark';

vi.mock('@/components/ui/avatar', () => ({
  Avatar: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  AvatarFallback: ({ children, className }: { children: React.ReactNode; className: string }) => (
    <span className={className}>{children}</span>
  ),
}));

it('keeps organization initials legible when the surrounding option receives focus', () => {
  const html = renderToStaticMarkup(<WorkspaceMark name="Árbol del Norte" />);
  expect(html).toContain('ÁD');
  expect(html).toContain('text-primary-foreground!');
});

it('shows the safe foreground color for the personal workspace icon', () => {
  expect(renderToStaticMarkup(<WorkspaceMark />)).toContain('text-foreground!');
});
