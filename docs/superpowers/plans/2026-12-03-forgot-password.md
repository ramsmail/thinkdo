# Forgot Password — Plan

**Date:** 2026-12-03
**Status:** Draft for review. Nothing here is implemented.
**Scope:** Web and mobile sign-in screens, the auth callback, and one new reset page. No schema change. No sync change.

## 1. Problem

Neither sign-in screen has a way to recover a password. The web login (`apps/web/app/login/page.tsx`) offers only sign-in, sign-up and resend-confirmation. The mobile login (`apps/mobile/src/app/login.tsx`) offers only sign-in and sign-up. A user who forgets their password can only be helped through the Supabase dashboard, which is the owner's route and not a user-facing one.

## 2. What is already in place

- **Supabase Auth** handles the email send and the token. The app uses `supabase.auth.signInWithPassword` and `signUp` already.
- **Web callback:** `apps/web/app/api/auth/callback/route.ts` already verifies `token_hash` + `type` (the `verifyOtp` path) and `code` (PKCE). A recovery link can use the same path. Today it always redirects to `/inbox`, so it needs a change (see §3).
- **Middleware** (`apps/web/middleware.ts`) checks cookie presence only. `/login` and `/api/auth/*` are public. A recovery session sets the same `sb-*-auth-token` cookie, so a `/reset-password` route is protected without middleware changes. Per CLAUDE.md, do not add verification logic to middleware.
- **Mobile scheme:** `apps/mobile/app.json` sets `"scheme": "thinkdo"`, so a `thinkdo://` deep link is available if needed.
- **Error handling:** the web page already has `describeAuthError`, which maps Supabase errors to user-facing messages. Reuse that style for reset errors.

## 3. Design

### 3.1 Web

1. **Login screen:** add a "Forgot password?" link under the password field, which switches to a `forgot` mode. The form then has only the email field and a "Send reset link" button.
2. **Send:** call `supabase.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/api/auth/callback?next=/reset-password` })`.
3. **Always show the same confirmation**, e.g. "If an account exists for that email, a reset link is on its way." Do not reveal whether the email is registered. Supabase already hides this on the server side, but the UI must not contradict it.
4. **Callback:** accept a `next` parameter, but only allow same-origin relative paths from a fixed allowlist (`/reset-password`, `/inbox`). Anything else falls back to `/inbox`. For `type === 'recovery'`, redirect to `/reset-password`. Do not use `next` as an open redirect.
5. **Reset page** (`apps/web/app/reset-password/page.tsx`): two password fields with a minimum length matching the sign-up rule, then `supabase.auth.updateUser({ password })`. On success, redirect to `/inbox`. If there is no session (expired or already-used link), show a message with a link back to `/login` and a "Send a new link" option.
6. **Sign out other sessions** after a successful reset with `supabase.auth.signOut({ scope: 'others' })`, so an old session on a lost device stops working. Confirm the call behaves as expected in the Supabase JS version used by the app before relying on it.

### 3.2 Mobile

**Recommended for v1: send the user to the web reset page.** The reset link opens in the browser, the user sets the new password on the web, and the mobile app signs in with that password afterwards. This is the same Supabase user, so no mobile code is needed to receive the link.

- Mobile "Forgot password?" button calls `supabase.auth.resetPasswordForEmail(email, { redirectTo: '<web origin>/api/auth/callback?next=/reset-password' })`.
- The mobile screen shows the same generic confirmation as the web.

**Deferred: in-app reset via `thinkdo://reset-password`.** This needs deep-link handling in Expo Router, parsing the recovery tokens (implicit `#access_token` or PKCE `code`), a `setSession` call, and an `updateUser` call. It also needs `thinkdo://reset-password` on the Supabase redirect allowlist. It is more work and a second place for silent failure. Build it only if users ask for it.

### 3.3 Supabase dashboard (manual, owner only)

These steps cannot be done from the repo:

1. **Authentication → URL Configuration:** add the web callback URL (`<web origin>/api/auth/callback`) to the redirect allowlist. Check the Site URL.
2. **Authentication → Email Templates → Reset Password:** confirm the link uses the token-hash form that the callback expects (`{{ .SiteURL }}/api/auth/callback?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password`, or the equivalent the template editor produces). A template that links straight to Supabase's `/verify` endpoint with a `redirect_to` the allowlist rejects will fail silently.
3. **Rate limits:** Supabase limits reset emails per hour. Check the value so a user who clicks repeatedly does not see a generic error.

Record the template and allowlist values in `docs/DISTRIBUTION.md` or a new `docs/AUTH_SETUP.md` once confirmed, so they can be checked again later.

## 4. Tasks

1. Web callback: `next` allowlist and `recovery` → `/reset-password` branch.
2. Web reset page with `updateUser`, expired-link state, and sign-out-others.
3. Web login: "Forgot password?" mode and the generic confirmation.
4. Mobile login: "Forgot password?" mode that sends the web reset link.
5. Supabase dashboard checks (§3.3), done by the project owner.
6. Manual end-to-end test (§5).

Each task is a separate commit with a conventional-commit message (`feat(auth): …`).

## 5. Tests

**Unit (apps/web/__tests__):**
- The callback's `next` handling: allowed paths pass, `https://evil.example`, `//evil.example`, and unknown paths fall back to `/inbox`.
- The callback redirects `type=recovery` to `/reset-password`.

**Manual, on a real email:**
- Request a reset from web. The email arrives, and the link opens the reset page.
- Set a new password. Then sign in on **web** and on **mobile** with the new password. Confirm both work. Do not only check that the save call succeeded (CLAUDE.md: silent failures).
- Reuse the same link. It should show the expired-link state.
- Request a reset for an unregistered email. The UI message should be identical to the registered case.

**Typecheck and lint:** `pnpm typecheck` and `pnpm lint` after the web and mobile changes. Run `pnpm build` before marking the work done.

## 6. Risks

- **Template mismatch:** the most likely failure. The email link works but the callback sees no `token_hash`, so the user lands on a generic error. Test the real email, not a mocked URL.
- **Mobile users who expect an in-app flow:** the web-first approach sends them to a browser. Tell them this in the confirmation text.
- **Open redirect:** `next` must come from the allowlist, not from the raw query string.

## 7. Open decisions

1. **Decided:** mobile uses the web-first reset for v1. The in-app deep link is deferred (§3.2).
2. **Decided:** after a reset, sign out the other sessions (§3.1, step 6).

## 8. Not in scope

- Changing the password while signed in (account settings). It can be added later with `updateUser` and a current-password check.
- Email change, MFA, and account deletion.
