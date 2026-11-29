import { z } from 'zod';
import type { OrganizationMessages } from './messages';

/** Shares input validation between the form and the public server action. */
export function createOrganizationSchema(messages: OrganizationMessages['validation']) {
  return z.strictObject({
    name: z.string().trim().min(1, messages.name).max(80, messages.name),
    slug: z
      .string()
      .trim()
      .min(2, messages.slug)
      .max(64, messages.slug)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, messages.slug),
  });
}

// Public inputs contain the organization details. The session determines the creator.
export type CreateOrganizationFields = z.infer<ReturnType<typeof createOrganizationSchema>>;
