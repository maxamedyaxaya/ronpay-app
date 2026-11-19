import { z } from 'zod';

import { en } from '@/i18n';

/**
 * Form checks for the account screens (CLAUDE.md §6: validate in the app before sending;
 * the API checks everything again). Messages come from i18n/en.ts.
 */

const t = en.auth;

export const emailSchema = z.string().trim().min(1, t.errEmailEmpty).email(t.errEmail).max(254, t.errEmail);
export const passwordSchema = z.string().min(8, t.errPasswordShort).max(128, t.errPasswordLong);
export const codeSchema = z.string().regex(/^\d{6}$/, t.errCode);

export const signUpSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, t.errName)
    .max(60, t.errName),
  email: emailSchema,
  password: passwordSchema,
});

export const logInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, t.errPasswordEmpty),
});

export const resetSchema = z.object({
  code: codeSchema,
  password: passwordSchema,
});

/** First error message per field, for the Input `error` prop. */
export function fieldErrors<T extends string>(error: z.ZodError): Partial<Record<T, string>> {
  const out: Partial<Record<T, string>> = {};
  for (const issue of error.issues) {
    const key = issue.path[0] as T | undefined;
    if (key && !out[key]) out[key] = issue.message;
  }
  return out;
}
