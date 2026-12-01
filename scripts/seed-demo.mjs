/**
 * Load the public demo data (supabase/seed.demo.sql) into an EMPTY demo database, then
 * give every demo account a strong random password and print them once. The passwords
 * are never written to a file; keep them in your password manager. See docs/demo.md.
 *
 *   node --env-file=.env.demo scripts/seed-demo.mjs            # the demo project
 *   node --env-file=.env.local scripts/seed-demo.mjs --local   # the local stack, to try it
 *
 * To start over on a demo database that already has data: scripts/reset-demo.mjs.
 */
import { randomBytes } from "node:crypto";
import { pathToFileURL } from "node:url";
import { DEMO_SEED_FILE, databaseState, demoTargetFromEnv, runSql } from "./demo-target.mjs";

/** 16 random characters (96 bits), letters, digits, - and _. */
const strongPassword = () => randomBytes(12).toString("base64url");

export async function seedDemo(target) {
  const { supabase } = target;
  const state = await databaseState(supabase);
  if (state !== "empty") {
    throw new Error(
      state === "demo"
        ? "This demo database already has data. Use scripts/reset-demo.mjs to start over."
        : "This database already has logins that aren't demo accounts. Refusing.",
    );
  }

  console.log(`Seeding demo data into ${target.url} ...`);
  await runSql(target, { file: DEMO_SEED_FILE });

  const { data: profiles, error } = await supabase
    .from("profiles")
    .select("id, role, username, must_change_password")
    .order("role")
    .order("username");
  if (error) throw new Error(`Couldn't read the demo accounts: ${error.message}`);

  const logins = [];
  for (const p of profiles) {
    const password = strongPassword();
    const { data, error: authError } = await supabase.auth.admin.updateUserById(p.id, {
      password,
    });
    if (authError)
      throw new Error(`Couldn't set a password for ${p.username}: ${authError.message}`);
    logins.push({ ...p, login: p.role === "admin" ? data.user.email : p.username, password });
  }

  // Setting a password clears must_change_password (database trigger), so put back what
  // the seed chose: the admin can sign in straight away; room 8 shows the forced change.
  const mustChange = profiles.filter((p) => p.must_change_password).map((p) => p.id);
  if (mustChange.length > 0) {
    const { error: flagError } = await supabase
      .from("profiles")
      .update({ must_change_password: true })
      .in("id", mustChange);
    if (flagError) throw new Error(`Couldn't restore must_change_password: ${flagError.message}`);
  }

  const width = Math.max(...logins.map((l) => l.login.length));
  console.log("\nDemo logins (shown once; save them in your password manager):\n");
  for (const l of logins) {
    const note = l.must_change_password ? "  (must choose a new password)" : "";
    console.log(`  ${l.role.padEnd(6)}  ${l.login.padEnd(width)}  ${l.password}${note}`);
  }
  console.log("");
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  seedDemo(demoTargetFromEnv()).catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  });
}
