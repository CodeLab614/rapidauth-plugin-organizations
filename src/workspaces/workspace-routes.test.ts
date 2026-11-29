import { expect, it } from 'vitest';
import { workspaceHome, workspaceSection } from './workspace-routes';

it('keeps the organization identifier inside one route segment', () => {
  expect(workspaceSection('settings', 'org/a #?')).toBe(
    `${workspaceHome}/settings/org%2Fa%20%23%3F`,
  );
});
