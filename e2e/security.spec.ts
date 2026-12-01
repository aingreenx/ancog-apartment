import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { ADMIN, FRANNIE, PASSWORD, login } from "./helpers";

const CARLA = "room8-carla-7780"; // seeded with a temporary password (must change it)

// Security audit (docs/audit-report.md): a signed-in tenant talks to the Supabase API
// directly, the way an attacker would, bypassing the app's pages.

function env(name: string): string {
  if (process.env[name]) return process.env[name]!;
  const line = readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .find((l) => l.startsWith(`${name}=`));
  if (!line) throw new Error(`${name} is not set (.env.local)`);
  return line.slice(name.length + 1).trim();
}

async function tenantClient() {
  const supabase = createClient(
    env("NEXT_PUBLIC_SUPABASE_URL"),
    env("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    {
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
  const { error } = await supabase.auth.signInWithPassword({
    email: `${FRANNIE}@tenants.ancog.local`,
    password: PASSWORD,
  });
  expect(error).toBeNull();
  return supabase;
}

test("a tenant reading the API directly only ever gets their own rows", async () => {
  const supabase = await tenantClient();
  const { data: stays } = await supabase.from("tenancies").select("id");
  const own = new Set((stays ?? []).map((s) => s.id));
  expect(own.size).toBeGreaterThan(0);

  for (const table of ["charges", "payments", "meter_readings", "tenancy_occupants"] as const) {
    const { data, error } = await supabase.from(table).select("tenancy_id");
    expect(error, table).toBeNull();
    for (const row of data ?? [])
      expect(own.has(row.tenancy_id), `${table} leaks another stay`).toBe(true);
  }
  const { data: tenants } = await supabase.from("tenants").select("id");
  expect(tenants).toHaveLength(1);
  const { data: rooms } = await supabase.from("rooms").select("number");
  expect(rooms).toEqual([{ number: 3 }]);
  const { data: balances } = await supabase.from("tenancy_balances").select("tenancy_id");
  for (const b of balances ?? []) expect(own.has(b.tenancy_id!)).toBe(true);
  const { data: audit } = await supabase.from("audit_log").select("id");
  expect(audit).toEqual([]);
});

test("a tenant cannot write money rows or call admin functions through the API", async () => {
  const supabase = await tenantClient();
  const { data: stays } = await supabase.from("tenancies").select("id").limit(1);
  const stayId = stays![0].id;

  const confirmed = await supabase.from("payments").insert({
    tenancy_id: stayId,
    paid_on: "2026-11-30",
    amount_centavos: 100,
    method: "cash",
    status: "confirmed",
  });
  expect(confirmed.error?.code).toBe("42501");

  const charge = await supabase.from("charges").insert({
    tenancy_id: stayId,
    type: "custom",
    description: "Free money",
    due_date: "2026-11-30",
    amount_centavos: -100,
  });
  expect(charge.error).not.toBeNull();

  const { data: own } = await supabase.from("payments").select("id").limit(1);
  for (const [fn, args] of [
    ["confirm_payment", { p_payment_id: own![0].id, p_allocations: [] }],
    ["void_payment", { p_payment_id: own![0].id, p_reason: "x" }],
    ["run_daily_billing", { p_today: "2027-01-01" }],
  ] as const) {
    const { error } = await supabase.rpc(fn, args as never);
    expect(error, fn).not.toBeNull();
  }

  const before = await supabase.from("payments").select("id").eq("id", own![0].id);
  await supabase.from("payments").delete().eq("id", own![0].id);
  const after = await supabase.from("payments").select("id").eq("id", own![0].id);
  expect(after.data).toEqual(before.data);
});

test("a tenant cannot open another stay's files by guessing the path", async () => {
  const supabase = await tenantClient();
  const someoneElse = "00000000-0000-0000-0000-000000000000";
  for (const bucket of ["meter-photos", "payment-proofs", "receipts", "settings"]) {
    const { data } = await supabase.storage.from(bucket).list(someoneElse);
    expect(data ?? [], bucket).toEqual([]);
    const { error } = await supabase.storage.from(bucket).download(`${someoneElse}/1.pdf`);
    expect(error, bucket).not.toBeNull();
  }
});

test("public sign-up is off", async () => {
  const anon = createClient(env("NEXT_PUBLIC_SUPABASE_URL"), env("NEXT_PUBLIC_SUPABASE_ANON_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await anon.auth.signUp({
    email: "intruder@example.com",
    password: "long-enough-1",
  });
  expect(error).not.toBeNull();
  expect(data.user).toBeNull();
});

test("server routes refuse the wrong caller", async ({ page, request }) => {
  // Signed out: the CSV export sends you to sign in; the push dispatcher wants its secret.
  const csv = await request.get("/admin/ledger/export", { maxRedirects: 0 });
  expect(csv.status()).toBe(307);
  expect(csv.headers()["location"]).toContain("/login");
  expect((await request.post("/api/push/dispatch")).status()).toBe(401);
  expect(
    (
      await request.post("/api/push/dispatch", { headers: { authorization: "Bearer wrong" } })
    ).status(),
  ).toBe(401);

  // Signed in as a tenant: the admin CSV export is not served.
  await page.goto("/login");
  await page.getByLabel("Username or email").fill(FRANNIE);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/portal$/);
  const res = await page.request.get("/admin/ledger/export");
  expect(res.headers()["content-type"] ?? "").not.toContain("text/csv");
});

test("login errors don't reveal whether a username exists", async ({ page }) => {
  const message = async (login: string) => {
    await page.goto("/login");
    await page.getByLabel("Username or email").fill(login);
    await page.getByLabel("Password").fill("wrong-password-1");
    await page.getByRole("button", { name: "Sign in" }).click();
    return page.getByRole("alert").filter({ hasText: /\w/ }).innerText();
  };
  expect(await message(FRANNIE)).toBe(await message("room9-nobody-0000"));
});

test("the public page shows no tenant names or balances", async ({ request }) => {
  const html = await (await request.get("/")).text();
  for (const secret of [
    "Frannie",
    "Reyes",
    "Bert",
    "Lopez",
    "Carla",
    "Mendoza",
    "Dino",
    "₱445",
    "₱8,045",
  ]) {
    expect(html, secret).not.toContain(secret);
  }
});

test("every page sends a Content-Security-Policy (M1)", async ({ page, request }) => {
  const check = (csp: string | undefined, path: string) => {
    expect(csp, path).toBeTruthy();
    expect(csp, path).toContain("default-src 'self'");
    expect(csp, path).toContain("frame-ancestors 'none'");
    expect(csp, path).toContain(env("NEXT_PUBLIC_SUPABASE_URL").replace(/\/$/, ""));
    // The browser tests run a production build: no eval allowed.
    expect(csp, path).not.toContain("'unsafe-eval'");
  };
  for (const path of ["/", "/login"]) {
    check((await request.get(path)).headers()["content-security-policy"], path);
  }

  await login(page, ADMIN);
  const admin = await page.goto("/admin");
  expect(admin?.url()).toMatch(/\/admin$/);
  check(admin?.headers()["content-security-policy"], "/admin");
});

test("the Auth API refuses passwords shorter than 8 characters (M2)", async () => {
  const supabase = await tenantClient();
  const { error } = await supabase.auth.updateUser({ password: "abc123" });
  expect(error?.code).toBe("weak_password");
});

test("the forced password change is cleared only by really changing it (M3)", async ({ page }) => {
  const service = createClient(env("NEXT_PUBLIC_SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: carla } = await service
    .from("profiles")
    .select("id")
    .eq("username", CARLA)
    .single();
  try {
    await page.goto("/login");
    await page.getByLabel("Username or email").fill(CARLA);
    await page.getByLabel("Password").fill(PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/change-password$/);

    await page.getByLabel("New password", { exact: true }).fill("a-new-password-1");
    await page.getByLabel("Repeat new password").fill("a-new-password-1");
    await page.getByRole("button", { name: "Save new password" }).click();
    await expect(page).toHaveURL(/\/portal$/);
    await page.goto("/portal/pay");
    await expect(page).toHaveURL(/\/portal\/pay$/);
  } finally {
    // Put the seeded account back for the next run.
    await service.auth.admin.updateUserById(carla!.id, { password: PASSWORD });
    await service.from("profiles").update({ must_change_password: true }).eq("id", carla!.id);
  }
});
