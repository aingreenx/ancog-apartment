# Security and correctness audit

**Scope:** the whole app as it will go live (branch `chore/audit`, based on
`design/sketchbook`): Next.js pages, server actions and route handlers; the Supabase
schema, row-level security (RLS), functions and storage; the money rules; dependencies;
and the repository's history.

**Method:** code reading; querying the live local database's catalog (RLS flags, view
options, function attributes and grants, policies, buckets); running every action as a
tenant; and automated tests. The new tests are
[`supabase/tests/security.test.sql`](../supabase/tests/security.test.sql) (57 pgTAP
checks) and [`e2e/security.spec.ts`](../e2e/security.spec.ts) (7 browser/API tests that
sign in as a tenant and call the Supabase API directly, as an attacker would).

## Summary

| Severity | Count | Fixed in this branch   |
| -------- | ----- | ---------------------- |
| Critical | 0     | —                      |
| High     | 0     | —                      |
| Medium   | 5     | No: issue drafts below |
| Low      | 10    | No: issue drafts below |

No critical or high problems were found in the app. Tenant isolation, role checks, the
money rules and storage are enforced **by the database**, not just the pages, and the new
tests prove it from a tenant's own session.

`npm audit` reports one **critical** advisory (`cross-spawn`). It is in a development
tool only (ESLint) and never runs in the live app; see **L1**. The only fixed version was
published 3 days ago, so it is scheduled rather than installed now.

## What was checked and holds up

| #   | Requirement                                                                                                           | Result                                         | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| --- | --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Every admin page, action and route checks the role on the server                                                      | OK                                             | All 13 `/admin` pages and 6 `/portal` pages call `requireUser(role)`; all 21 admin/tenant server actions call it first; `/admin/ledger/export` calls `requireUser("admin")`; `/receipts/[no]` relies on RLS; `/api/push/dispatch` needs its secret. A tenant opening admin URLs is sent home (`e2e/access.spec.ts`), and the admin CSV isn't served to a tenant (`e2e/security.spec.ts`).                                                                                                 |
| 2   | Tenant A can't read or change tenant B's data (no IDOR)                                                               | OK                                             | RLS on every table. A tenant session sees none of another tenant's tenant row, profile, stay, room, charges, balances (views), payments, allocations, receipts, notifications, push subscriptions, occupants or files (`security.test.sql` checks 1–16; `e2e/security.spec.ts`). Every ID a tenant sends (`chargeId`, `proofPath`, notification and push IDs) is re-checked by RLS or the server.                                                                                         |
| 3   | Tenants can only submit a pending payment for their own stay and change their password                                | OK                                             | The payment insert policy requires their own stay, `pending_review`, GCash/bank, `submitted_by = auth.uid()`, no reviewer, and the bill (if any) belongs to their stay. Inserts for another stay, another stay's bill, `confirmed`, or with `reviewed_by` are refused. Updates and deletes change nothing. Charges, readings, rates, allocations, other people's notifications and push subscriptions, and uploads other than their own payment proofs are refused (`security.test.sql`). |
| 4   | RLS on every table; views use `security_invoker`; `SECURITY DEFINER` functions set `search_path` and check the caller | OK                                             | Every `public` table has RLS (`private.push_dispatch` is not reachable through the API; see L10). All 3 views have `security_invoker=true`. All 12 definer functions have `search_path=''`. The two that do work (`run_daily_billing`, `notify_overdue_summary`) refuse signed-in non-admins, and anon can't execute them. Trigger functions can't be called directly. `import_notebook` is service-role only.                                                                            |
| 5   | Storage is private, with short-lived links and no path guessing                                                       | OK                                             | Buckets `meter-photos`, `payment-proofs`, `receipts` and `settings` are all private. Tenants read only `<their stay id>/…`, upload only to their own `payment-proofs` folder, and can't list or download another folder (`security.test.sql`, `e2e/security.spec.ts`). Signed links last 30–60 minutes.                                                                                                                                                                                   |
| 6   | `must_change_password` enforced; public sign-up off                                                                   | OK, two small gaps (L2)                        | `requireUser` redirects to `/change-password` on every page and action. `enable_signup: false`, and an anon `signUp` is refused (`e2e/security.spec.ts`).                                                                                                                                                                                                                                                                                                                                 |
| 7   | Service-role and VAPID private keys server-only; no secrets in git                                                    | OK                                             | Used only in `lib/supabase/admin.ts` (`server-only`), `lib/notifications/push.ts`, `lib/settings/files.ts`, and admin actions after `requireUser("admin")`. No `NEXT_PUBLIC_` secret. `git log --all` contains no `.env` file (only `.env.example`), no JWT, no `sb_secret_` and no VAPID private key.                                                                                                                                                                                    |
| 8   | Scheduled job can't be triggered by others                                                                            | OK (no `CRON_SECRET` needed)                   | The daily job runs **inside the database** (pg_cron), not over HTTP, and refuses non-admin callers. The one scheduled HTTP endpoint, `/api/push/dispatch`, needs `PUSH_DISPATCH_SECRET` (constant-time compare) and answers 401 otherwise (`e2e/security.spec.ts`).                                                                                                                                                                                                                       |
| 9   | Public page exposes only counts and prices                                                                            | OK                                             | It runs with the anon key and can call only `public_rooms()` (room number, rent, free/taken) and `public_contact()` (address, phone, Facebook, map). Anon reads 0 rows from every table and view. The page HTML contains no tenant names or balances (`security.test.sql`, `e2e/security.spec.ts`).                                                                                                                                                                                       |
| 10  | Server-side validation                                                                                                | OK (manual, no zod; L3, L4)                    | Every action re-validates: amounts with a strict peso parser (positive, at most 2 decimals, safe integers); readings whole kWh (and the database refuses a reading lower than the previous one); dates by `YYYY-MM-DD` shape.                                                                                                                                                                                                                                                             |
| 11  | Allocations never exceed the payment or what a bill owes                                                              | OK                                             | The `payment_allocations_check` trigger locks both rows (`FOR UPDATE`) and refuses either case (`security.test.sql`, plus existing tests).                                                                                                                                                                                                                                                                                                                                                |
| 12  | Double clicks or two admins confirming at once                                                                        | OK                                             | `confirm_payment` locks the payment and refuses unless it's `pending_review`; receipts are unique per payment; `receipt_no` is a generated identity (unique). A second confirm is refused, leaving 1 receipt and 1 allocation (`security.test.sql`).                                                                                                                                                                                                                                      |
| 13  | Money tests                                                                                                           | OK                                             | Notebook reference (`electricity`, `balances`, `notebook`, `payments.test.sql`), partial payments, credit, bills I choose (`payment-preview.test.ts`), voiding (balance restored, receipt marked VOID; now in `security.test.sql`), move-out (`move_out.test.sql`, `move-out-preview.test.ts`), due days 29–31 (`room-status`, `due`), rate by date (`electricity.test.ts`).                                                                                                              |
| 14  | Login errors don't reveal usernames                                                                                   | OK                                             | The same "Wrong username or password." for an existing and an unknown username (`e2e/security.spec.ts`).                                                                                                                                                                                                                                                                                                                                                                                  |
| 15  | No `dangerouslySetInnerHTML`; security headers                                                                        | Partly (M1)                                    | No `dangerouslySetInnerHTML` anywhere. `X-Frame-Options: DENY`, `X-Content-Type-Options`, `Referrer-Policy` and `Permissions-Policy` are set; **CSP is missing**.                                                                                                                                                                                                                                                                                                                         |
| 16  | Upload type and size limits                                                                                           | OK (L7)                                        | Enforced by each bucket: images or PDF, 10 MB (photos and proofs), 5 MB (receipts), 2 MB (settings).                                                                                                                                                                                                                                                                                                                                                                                      |
| 17  | `npm audit`                                                                                                           | 1 critical (dev only), 3 moderate (build only) | L1, M5.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 18  | No real tenant names or phone numbers                                                                                 | OK (L9)                                        | The seed, templates and tests use made-up people. The owner's real phone number and map link live only in the database (Settings), not the repo.                                                                                                                                                                                                                                                                                                                                          |

## Findings

### Medium

**M1. No Content-Security-Policy.** `next.config.ts:6`

- _What's wrong:_ the other headers are set, but there's no CSP. Supabase's browser session cookie is readable by JavaScript (needed by `@supabase/ssr`), so any future XSS could read a session. A CSP limits what injected script can do or send.
- _Fix:_ add a CSP via the proxy with a per-request nonce (Next.js "Content Security Policy" guide): `default-src 'self'`; `script-src 'self' 'nonce-…'`; `connect-src 'self' <supabase url> wss://<supabase host>`; `img-src 'self' data: blob: <supabase url>`; `frame-src https://maps.google.com https://www.google.com`; `frame-ancestors 'none'`; `form-action 'self'`; `base-uri 'self'`. Test the map embed, service worker, uploads and PDF receipts.

**M2. Supabase Auth allows 6-character passwords and password changes without re-authentication.** `supabase/config.jsonc:212,263` (and the production dashboard)

- _What's wrong:_ the app's forms require 8+ characters, but a tenant (or someone holding a stolen session) can call the Auth API directly and set a 6-character password, without the current one.
- _Fix:_ set `minimum_password_length: 8` and `secure_password_change: true` in `config.jsonc`, and the same in production (Authentication → Policies). The admin "change password" form already asks for the current password.

**M3. A tenant can clear "must change password" without changing it.** `supabase/migrations/20261126111811_rls_policies.sql:54-71`

- _What's wrong:_ `mark_password_changed()` is executable by any signed-in user. Calling it directly skips the forced change, so the admin-issued temporary password keeps working.
- _Fix:_ in `changePassword` (`src/lib/auth/actions.ts`), clear the flag server-side with the service role right after `updateUser` succeeds; revoke `execute` on `mark_password_changed` from `authenticated`. Test: a tenant RPC call is refused.

**M4. Push subscription endpoints aren't restricted.** `src/lib/notifications/actions.ts:44`

- _What's wrong:_ any `https://` URL is accepted as a "push endpoint", and the server then POSTs to it whenever that user gets a notification. A signed-in user can make the server send requests to a URL of their choice.
- _Fix:_ accept only known push services (`fcm.googleapis.com`, `*.push.apple.com`, `web.push.apple.com`, `updates.push.services.mozilla.com`, `*.notify.windows.com`), checked by hostname in the action, and a `CHECK` in the database.

**M5. `npm audit`: `glob` ≤ 14.0.5 (moderate, ×3).** `package.json:57` (override)

- _What's wrong:_ `@serwist/build` uses `glob` 14.0.4 (pinned by our override), which is affected by GHSA-qxr8-q827-836c. It runs only at build time, on our own files.
- _Fix:_ bump the override to `glob` 14.0.6 (published 2026-11-12, more than 2 weeks old).

### Low

**L1. `npm audit` critical: `cross-spawn` < 7.1.0** (GHSA-ghv9-86vm-4v8m, command injection on Windows when spawning batch files).

- _What's wrong:_ it comes in only through ESLint (a dev dependency); it's not in the server or browser bundles, and nothing in the app spawns processes from user input. Real exposure: low.
- _Fix:_ add an override to `cross-spawn` 7.1.x once it's two weeks old (7.1.0 was published 2026-11-28, so from 2026-12-12), under the project's rule of only installing package versions at least two weeks old.

**L2. Forced password change not enforced on the receipt download and notification actions.** `src/app/receipts/[receiptNo]/route.ts:15`, `src/lib/notifications/actions.ts:9`

- _What's wrong:_ they use `getSessionUser()`, so a tenant who hasn't replaced their temporary password can still download their own receipts and mark notifications read. They see only their own data (RLS).
- _Fix:_ redirect or 403 when `mustChangePassword`.

**L3. Dates are checked only by shape.** `src/app/admin/payments/actions.ts:31`, `src/app/admin/readings/actions.ts:27`, `src/app/admin/tenants/[tenancyId]/move-out/actions.ts:18`, `src/app/admin/tenants/[tenancyId]/actions.ts:15`

- _What's wrong:_ "2026-02-31" passes the check; Postgres then refuses it, and the admin sees a generic error.
- _Fix:_ one shared `isValidDate()` (round-trip through `Date.UTC`) with a clear message.

**L4. No schema validation library.**

- _What's wrong:_ validation is hand-written per action (it is present and correct), which makes it easy to miss a field in a future action.
- _Fix:_ adopt zod schemas for action inputs.

**L5. Tenant payments made through the API directly aren't fully bounded.** `supabase/migrations/20261126131814_gcash_payments.sql:13`

- _What's wrong:_ RLS doesn't limit `paid_on` (could be in the future), the amount (any positive value) or `proof_path` (could name another file). The server action checks these, and every such payment is reviewed by an admin before it counts.
- _Fix:_ add `paid_on <= app_today()` and `proof_path is null or proof_path like tenancy_id || '/%'` to the policy.

**L6. Reused GCash reference numbers aren't flagged.**

- _What's wrong:_ the same reference can be submitted twice (by mistake or on purpose).
- _Fix:_ on the review screen, warn "This reference was already used on <date>".

**L7. Uploads up to 10 MB.** `supabase/migrations/20261126111811_rls_policies.sql:193-194`

- _What's wrong:_ photos and proofs allow 10 MB (the brief suggests 5 MB).
- _Fix:_ lower to 5 MB once the browser resizes photos before upload (modern phone photos are often over 5 MB).

**L8. CSV export doesn't neutralise formulas.** `src/lib/admin/ledger.ts:190`

- _What's wrong:_ cells starting with `=`, `+`, `-` or `@` are written as-is, and Excel may run them as formulas. The values are admin-entered (names, descriptions).
- _Fix:_ prefix such cells with `'`.

**L9. The business's real Facebook page ID is in a test.** `src/lib/settings/format.test.ts:101`

- _What's wrong:_ it's public business information, not a tenant's, but the repo is meant to hold no real contact details.
- _Fix:_ use a made-up ID in the test.

**L10. `private.push_dispatch` has RLS off.** `supabase/migrations/20261126132246_notifications.sql:100`

- _What's wrong:_ nothing today: the `private` schema isn't exposed through the API, and anon/authenticated have no `USAGE` on it. It holds the dispatch secret, so defence in depth helps.
- _Fix:_ `alter table private.push_dispatch enable row level security;` (no policies).

### Informational

- **Receipt numbers** come from an identity: never duplicated, but a rolled-back confirm can leave a gap. This is fine for acknowledgement receipts; note it if official numbering is ever required.
- **Auth email changes:** a tenant can request an email change through the Auth API, but `double_confirm_changes` requires confirming at the internal address, which can't receive mail, so it has no effect. In production, also disable email change in Auth settings if it's not needed.
- **Rate limits:** sign-in attempts are rate-limited by Supabase Auth (30 per 5 minutes per IP locally; check the production value).

## GitHub issue drafts (medium and low)

Copy each into a new issue.

---

**Title:** Add a Content-Security-Policy header
**Labels:** security, medium
**Body:** No CSP today (`next.config.ts:6`). Add a nonce-based CSP via the proxy: `default-src 'self'`; scripts by nonce; `connect-src` self + Supabase (https and wss); `img-src` self, data:, blob:, Supabase; `frame-src` Google Maps; `frame-ancestors 'none'`; `form-action 'self'`; `base-uri 'self'`.
**Done when:** the header is present on every page; the map, uploads, receipts, the service worker and push all still work; the e2e tests pass.

---

**Title:** Require 8+ character passwords and re-authentication in Supabase Auth
**Labels:** security, medium
**Body:** `supabase/config.jsonc:212` has `minimum_password_length: 6` and `:263` has `secure_password_change: false`. The Auth API lets a session set a 6-character password without the current one. Set 8 and `true` here and in the production dashboard.
**Done when:** an Auth API password update with 6 characters, or without re-authentication, is refused.

---

**Title:** Tenants can skip the forced password change via `mark_password_changed()`
**Labels:** security, medium
**Body:** Clear `must_change_password` server-side in `changePassword` (service role, after `updateUser`) and revoke execute on `mark_password_changed()` from `authenticated`.
**Done when:** a pgTAP test shows a tenant's RPC call refused, and the change-password flow still clears the flag.

---

**Title:** Only accept real push-service endpoints for push subscriptions
**Labels:** security, medium
**Body:** `src/lib/notifications/actions.ts:44` accepts any https URL, and the server POSTs to it. Allow-list FCM, Apple, Mozilla and Windows push hosts in the action, and add a database `CHECK`.
**Done when:** a subscription with another host is refused, and real browsers still subscribe.

---

**Title:** Bump the glob override to 14.0.6 (npm audit moderate)
**Labels:** dependencies, medium
**Body:** `package.json:57` pins `glob` 14.0.4 for `@serwist/build`; GHSA-qxr8-q827-836c affects ≤ 14.0.5. 14.0.6 is more than two weeks old.
**Done when:** `npm audit` shows no `glob` advisory, and the build still produces `/serwist/sw.js`.

---

**Title:** Upgrade cross-spawn to 7.1.x after 2026-12-12 (npm audit critical, dev-only)
**Labels:** dependencies, low
**Body:** It comes in through ESLint only (GHSA-ghv9-86vm-4v8m, Windows batch-file spawning). 7.1.0 was published 2026-11-28; wait until it's two weeks old, then add an override.
**Done when:** `npm audit` shows 0 critical.

---

**Title:** Enforce the forced password change on receipt downloads and notification actions
**Labels:** security, low
**Body:** `src/app/receipts/[receiptNo]/route.ts:15` and `src/lib/notifications/actions.ts:9` use `getSessionUser()`. Refuse when `mustChangePassword`.
**Done when:** a tenant with a temporary password gets 403 or a redirect from both.

---

**Title:** Validate real calendar dates in server actions
**Labels:** correctness, low
**Body:** The actions check only `YYYY-MM-DD` shape (payments:31, readings:27, move-out:18, tenants:15). Add a shared `isValidDate()` with a clear message.
**Done when:** "2026-02-31" gets a friendly error in each form; unit-tested.

---

**Title:** Use zod schemas for server action inputs
**Labels:** maintainability, low
**Body:** Replace hand-written parsing with zod schemas per action (amounts, dates, kWh, IDs) so new actions can't skip validation.
**Done when:** every action parses its `FormData` through a schema; tests cover the schemas.

---

**Title:** Tighten the tenant payment insert policy
**Labels:** security, low
**Body:** `supabase/migrations/20261126131814_gcash_payments.sql:13`: also require `paid_on <= app_today()` and `proof_path` inside the tenant's own folder.
**Done when:** pgTAP refuses a future date and a foreign `proof_path`.

---

**Title:** Warn when a GCash reference number was already used
**Labels:** feature, low
**Body:** On Payments to review, show "Already used on <date> (Room N)" when `reference_no` matches another payment.
**Done when:** the warning shows for a reused reference.

---

**Title:** Resize photos in the browser, then lower upload limits to 5 MB
**Labels:** security, low
**Body:** `meter-photos` and `payment-proofs` allow 10 MB. Resize to about 2000 px before upload, then set the buckets to 5 MB.
**Done when:** phone photos upload under 5 MB and the buckets refuse larger files.

---

**Title:** Neutralise spreadsheet formulas in the ledger CSV
**Labels:** security, low
**Body:** `src/lib/admin/ledger.ts:190`: prefix cells starting with `=`, `+`, `-` or `@` with `'`.
**Done when:** unit test: a tenant named "=1+1" exports as `'=1+1`.

---

**Title:** Replace the real Facebook page ID in the format test
**Labels:** chore, low
**Body:** `src/lib/settings/format.test.ts:101` uses the business's page ID; use a made-up number.
**Done when:** no real contact details are in the repo.

---

**Title:** Enable RLS on private.push_dispatch (defence in depth)
**Labels:** security, low
**Body:** `supabase/migrations/20261126132246_notifications.sql:100`: not reachable today, but it holds the dispatch secret. Enable RLS with no policies.
**Done when:** a pgTAP check shows RLS enabled; the dispatch job still runs.
