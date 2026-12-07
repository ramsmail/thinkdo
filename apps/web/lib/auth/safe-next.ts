// Allowlist for the `next` query parameter on /api/auth/callback. Only these
// in-app paths may be used as a redirect target, so the callback cannot be used
// as an open redirect.
const ALLOWED_NEXT_PATHS = ['/inbox', '/reset-password'] as const;

export const DEFAULT_AUTH_REDIRECT = '/inbox';

export function safeNextPath(next: string | null | undefined): string {
  if (!next) return DEFAULT_AUTH_REDIRECT;
  return (ALLOWED_NEXT_PATHS as readonly string[]).includes(next)
    ? next
    : DEFAULT_AUTH_REDIRECT;
}
