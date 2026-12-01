/**
 * Wipe the public demo database and load the demo data again, with new passwords
 * (printed once). Only ever the demo project: it refuses any other URL, the production
 * project, and any database that doesn't already hold the demo data. See docs/demo.md.
 *
 *   node --env-file=.env.demo scripts/reset-demo.mjs --yes
 *   node --env-file=.env.local scripts/reset-demo.mjs --local --yes   # the local stack
 *
 * Without --yes it only says what it would do.
 */
import { DEMO_ADMIN_ID, databaseState, demoTargetFromEnv, runSql } from "./demo-target.mjs";
import { seedDemo } from "./seed-demo.mjs";

const BUCKETS = ["meter-photos", "payment-proofs", "receipts", "settings"];

// Same tables the database tests start from; CASCADE reaches every table that points at
// them (stays, bills, payments, receipts, notifications, push subscriptions...).
// TRUNCATE skips the no-delete triggers that protect money rows.
const WIPE_SQL = `
begin;
truncate public.profiles, public.rooms, public.tenants, public.electricity_rates, public.audit_log cascade;
delete from auth.users;
update public.app_settings set gcash_name = null, gcash_number = null, gcash_qr_path = null,
  apartment_address = null, receipt_signature_path = null, contact_phone = null,
  facebook_url = null, maps_url = null, map_lat = null, map_lng = null;
commit;
`;

/** Every file path in a bucket (folders are listed recursively). */
async function listFiles(supabase, bucket, prefix = "") {
  const paths = [];
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await supabase.storage
      .from(bucket)
      .list(prefix, { limit: 100, offset });
    if (error) throw new Error(`Couldn't list ${bucket}/${prefix}: ${error.message}`);
    for (const item of data) {
      const path = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id === null) paths.push(...(await listFiles(supabase, bucket, path)));
      else paths.push(path);
    }
    if (data.length < 100) return paths;
  }
}

async function emptyBuckets(supabase) {
  for (const bucket of BUCKETS) {
    const paths = await listFiles(supabase, bucket);
    for (let i = 0; i < paths.length; i += 100) {
      const { error } = await supabase.storage.from(bucket).remove(paths.slice(i, i + 100));
      if (error) throw new Error(`Couldn't empty ${bucket}: ${error.message}`);
    }
    console.log(`  ${bucket}: ${paths.length} file(s) removed`);
  }
}

async function main() {
  const target = demoTargetFromEnv();
  const { supabase } = target;

  const state = await databaseState(supabase);
  if (state === "other") {
    throw new Error(
      `This database has logins but no demo admin (${DEMO_ADMIN_ID}). It may hold real data. Refusing.`,
    );
  }
  console.log(
    `Target: ${target.url} (${target.local ? "local stack" : `demo project ${target.ref}`})`,
  );
  if (!process.argv.includes("--yes")) {
    console.log("Would delete every login, room, tenant, bill, payment and file, then re-seed.");
    console.log("Add --yes to do it.");
    return;
  }

  if (state === "demo") {
    console.log("Wiping the demo data ...");
    await emptyBuckets(supabase);
    await runSql(target, { sql: WIPE_SQL });
  }
  await seedDemo(target);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
