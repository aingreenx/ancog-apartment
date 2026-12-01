# Public demo

A separate copy of the app with **sample data only**, so the owner can try it on her phone
before the real one goes live. It has its own Supabase project (`ancog-demo`) and its own
Vercel project. It never shares a database, keys or logins with production.

In demo mode (`NEXT_PUBLIC_DEMO_MODE=true`) every page shows
“Demo – sample data only. Nothing here is real.”, every page has
`<meta name="robots" content="noindex, nofollow">`, and `/robots.txt` disallows everything.

The demo data is `supabase/seed.demo.sql`: the same rooms, stays, bills and payments as the
local seed, with made-up people (Juana Dela Cruz, Pedro Santos, Rosa Villanueva, Ramon
Garcia) and a fake GCash account. **Never put real tenants, phone numbers or payments in the
demo.** Anyone with a login can see it.

Steps marked **(you)** need your own accounts.

## 1. Create the Supabase project (you)

1. <https://supabase.com/dashboard> → **New project**. Name it **`ancog-demo`**, region
   **Southeast Asia (Singapore)**. Save the database password in your password manager.
2. Note the **project ref**: the 20 letters/digits in the project URL,
   `https://<project-ref>.supabase.co` (also under Project Settings → General).
3. **Authentication → Sign In / Providers:**
   - turn **off** “Allow new users to sign up”;
   - **Email:** set **Minimum password length** to **8** and turn **on** **Secure password
     change** (the same as production, see [deploy.md](deploy.md) step 2).
4. **Authentication → URL Configuration:** leave for now. You'll set the Site URL in step 5,
   once Vercel has given you the address.

## 2. Make `.env.demo` on your computer (you)

Create a file named **`.env.demo`** in the project folder. Git ignores every `.env*` file,
so it can't be committed. Fill it in from the demo project:

```bash
# The demo project ONLY. The demo scripts refuse to run against anything else.
DEMO_PROJECT_REF=<project-ref>
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<Project Settings → API keys → service_role / secret key>
# Connect → Session pooler connection string, with the database password filled in.
SUPABASE_DB_URL=postgresql://postgres.<project-ref>:<password>@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres
# Optional, recommended: Database settings → SSL configuration → Download certificate.
# SUPABASE_DB_CA_FILE=C:/path/to/prod-ca-2021.crt
```

## 3. Push the schema and load the demo data

```bash
# Migrations only (no --include-seed: the local seed has the well-known local passwords)
npx supabase db push --remote="<SUPABASE_DB_URL from .env.demo>"

# Demo data, then a strong random password for every account, printed ONCE
npm run demo:seed
```

The seed prints a table like this:

```text
Demo logins (shown once; save them in your password manager):

  admin   admin@demo.ancog.local  ••••••••••••••••
  tenant  room12-ramon-5093       ••••••••••••••••
  tenant  room3-juana-4612        ••••••••••••••••
  tenant  room5-pedro-2231        ••••••••••••••••
  tenant  room8-rosa-7780         ••••••••••••••••  (must choose a new password)
```

Save them straight away: they aren't stored anywhere else. If you lose them, run the reset
in step 8 to get new ones.

- The **admin** (`admin@demo.ancog.local`) can sign in straight away.
- **Rosa (room 8)** has to choose a new password at first sign-in, to show what a new tenant
  sees.
- Tenants sign in with the username, e.g. `room3-juana-4612`.

The script only seeds an **empty** database. If the database already has data, it refuses.

## 4. Deploy to Vercel (you)

1. Generate new push keys and a dispatch secret for the demo (don't reuse production's):

   ```bash
   node -e "console.log(require('web-push').generateVAPIDKeys())"
   node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
   ```

2. <https://vercel.com/new> → import this GitHub repository as a **new project** named
   **`ancog-demo`** (separate from the production project). Framework: Next.js (detected).
   Under **Settings → Git**, set the production branch to the branch you want to demo.
3. **Settings → Environment Variables** (Production), from the demo project and step 1:

   | Variable                        | Value                                               | Secret? |
   | ------------------------------- | --------------------------------------------------- | ------- |
   | `NEXT_PUBLIC_DEMO_MODE`         | `true`                                              | no      |
   | `NEXT_PUBLIC_SUPABASE_URL`      | `https://<project-ref>.supabase.co`                 | no      |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | demo project → API keys → anon / publishable key    | no      |
   | `SUPABASE_SERVICE_ROLE_KEY`     | demo project → API keys → service_role / secret key | **yes** |
   | `NEXT_PUBLIC_VAPID_PUBLIC_KEY`  | `publicKey` from step 1                             | no      |
   | `VAPID_PRIVATE_KEY`             | `privateKey` from step 1                            | **yes** |
   | `VAPID_SUBJECT`                 | `mailto:` plus an email address you check           | no      |
   | `PUSH_DISPATCH_SECRET`          | the random string from step 1                       | **yes** |

   Mark the secret ones **Sensitive**. Variables starting with `NEXT_PUBLIC_` are built into
   the app, so after changing any of them, **redeploy**.

4. **Deploy.** Note the address, e.g. `https://ancog-demo.vercel.app`.

> Vercel's free Hobby plan is for non-commercial use. A short trial with sample data is
> fine to check against their terms; the real app needs Pro (see [deploy.md](deploy.md)).

## 5. Point Supabase Auth at the demo address (you)

Demo project → **Authentication → URL Configuration**:

- **Site URL:** the Vercel address from step 4, e.g. `https://ancog-demo.vercel.app`
- **Redirect URLs:** the same address

Check again that **Allow new users to sign up** is **off** (step 1).

## 6. Connect push notifications (one SQL statement)

Demo project → **SQL Editor**, so its 5-minute job can ask the demo app to send pushes:

```sql
insert into private.push_dispatch (url, secret)
values ('https://<demo address>/api/push/dispatch', '<PUSH_DISPATCH_SECRET>');
```

The daily billing and overdue jobs run in the demo database too, so new rent bills appear
over time, as in the real app.

## 7. Try it on a phone

- [ ] The yellow “Demo – sample data only” strip is at the top of every page
- [ ] `https://<demo address>/robots.txt` says `Disallow: /`
- [ ] Sign in as the admin: dashboard, rooms, Payments to review (Rosa's GCash payment)
- [ ] Sign in as `room3-juana-4612`: bills, payments, receipts
- [ ] Sign in as `room8-rosa-7780`: asked to choose a new password first
- [ ] Android: **Install app**; iPhone Safari: Share → **Add to Home Screen**; turn on
      notifications

Give the owner her logins in person or through a password manager, not in a chat.

## 8. Start over (reset)

Wipes every login, room, tenant, bill, payment and uploaded file in the demo database, loads
the demo data again, and prints **new** passwords (the old ones stop working):

```bash
npm run demo:reset            # says what it would do
npm run demo:reset -- --yes   # does it
```

It keeps the schema, the scheduled jobs and the push connection from step 6.

**It can't touch production.** It refuses unless all of these hold:

- `NEXT_PUBLIC_SUPABASE_URL` is exactly `https://<DEMO_PROJECT_REF>.supabase.co`;
- `SUPABASE_DB_URL` is for the same project;
- that project isn't the production one (compared with `.env.remote` or
  `PRODUCTION_SUPABASE_URL`, if present);
- the database is empty or already holds the demo admin. A database with any other logins
  is never wiped.

To try the scripts on your local stack first: `node --env-file=.env.local
scripts/reset-demo.mjs --local --yes` (afterwards, `npm run db:reset` brings back the
normal local seed).

## 9. Keep it awake, or take it down

- Free Supabase projects **pause after a week without activity**. Open the demo now and
  then, or restore it from the dashboard when it's paused.
- When the demo is no longer needed: delete the `ancog-demo` Vercel project and the
  `ancog-demo` Supabase project, and delete `.env.demo`.
