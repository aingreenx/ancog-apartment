// Shared by scripts/seed-demo.mjs and scripts/reset-demo.mjs: which database they may
// write to, and how. They refuse anything that isn't clearly the demo project, so they
// can never touch production. See docs/demo.md.
import { existsSync, readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import pg from "pg";

/** The demo admin from supabase/seed.demo.sql. Its presence marks a demo database. */
export const DEMO_ADMIN_ID = "11111111-0000-0000-0000-000000000001";
export const DEMO_ADMIN_USERNAME = "demo-admin";
export const DEMO_SEED_FILE = "supabase/seed.demo.sql";
const PROJECT_REF = /^[a-z0-9]{20}$/;
const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost"]);
const LOCAL_DB_URL = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

/** Project ref from a hosted Supabase URL (https://<ref>.supabase.co), or null. */
export function projectRef(url) {
  try {
    const { protocol, hostname } = new URL(url);
    const m = hostname.match(/^([a-z0-9]{20})\.supabase\.co$/);
    return protocol === "https:" && m ? m[1] : null;
  } catch {
    return null;
  }
}

/**
 * Decide whether the scripts may write to this target. Pure, so it can be tested.
 * Returns { ok: true, local, ref } or { ok: false, error }.
 *
 * - local: only the local Supabase stack (http://127.0.0.1 or localhost).
 * - hosted: NEXT_PUBLIC_SUPABASE_URL must be https://<DEMO_PROJECT_REF>.supabase.co,
 *   SUPABASE_DB_URL must be for the same project, and the ref must differ from the
 *   production project's (from .env.remote or PRODUCTION_SUPABASE_URL).
 */
export function checkDemoTarget({ url, dbUrl, demoRef, productionUrl, local }) {
  if (!url) return { ok: false, error: "NEXT_PUBLIC_SUPABASE_URL is not set." };

  if (local) {
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      return { ok: false, error: `Not a URL: ${url}` };
    }
    if (parsed.protocol !== "http:" || !LOCAL_HOSTS.has(parsed.hostname)) {
      return { ok: false, error: `--local only works with the local stack, not ${url}.` };
    }
    return { ok: true, local: true, ref: null };
  }

  if (!demoRef || !PROJECT_REF.test(demoRef)) {
    return {
      ok: false,
      error:
        "Set DEMO_PROJECT_REF to the demo project's ref (20 letters/digits, see docs/demo.md).",
    };
  }
  const ref = projectRef(url);
  if (ref !== demoRef) {
    return {
      ok: false,
      error: `NEXT_PUBLIC_SUPABASE_URL (${url}) is not the demo project (${demoRef}). Refusing.`,
    };
  }
  if (!dbUrl) return { ok: false, error: "SUPABASE_DB_URL is not set." };
  if (!dbUrl.includes(demoRef)) {
    return { ok: false, error: "SUPABASE_DB_URL is not for the demo project. Refusing." };
  }
  const productionRef = productionUrl ? projectRef(productionUrl) : null;
  if (productionRef && productionRef === demoRef) {
    return { ok: false, error: "DEMO_PROJECT_REF is the production project. Refusing." };
  }
  return { ok: true, local: false, ref };
}

/** Read one variable from a dotenv file, if the file exists. */
function readEnvFile(path, name) {
  if (!existsSync(path)) return undefined;
  const line = readFileSync(path, "utf8")
    .split(/\r?\n/)
    .find((l) => l.startsWith(`${name}=`));
  return line?.slice(name.length + 1).trim() || undefined;
}

/** Check the target from the environment and connect, or exit with the reason. */
export function demoTargetFromEnv(argv = process.argv.slice(2)) {
  const env = process.env;
  const check = checkDemoTarget({
    url: env.NEXT_PUBLIC_SUPABASE_URL,
    dbUrl: env.SUPABASE_DB_URL,
    demoRef: env.DEMO_PROJECT_REF,
    productionUrl:
      env.PRODUCTION_SUPABASE_URL ?? readEnvFile(".env.remote", "NEXT_PUBLIC_SUPABASE_URL"),
    local: argv.includes("--local"),
  });
  if (!check.ok) {
    console.error(check.error);
    process.exit(1);
  }
  if (!env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error("SUPABASE_SERVICE_ROLE_KEY is not set.");
    process.exit(1);
  }
  const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return { ...check, url: env.NEXT_PUBLIC_SUPABASE_URL, dbUrl: env.SUPABASE_DB_URL, supabase };
}

/**
 * The database's state: "empty" (no logins yet), "demo" (has the demo admin), or
 * "other" (has logins but no demo admin: maybe real data, so never wipe it).
 */
export async function databaseState(supabase) {
  const { data, error } = await supabase.from("profiles").select("id, username").limit(1000);
  if (error) throw new Error(`Couldn't read profiles: ${error.message}`);
  if (data.length === 0) return "empty";
  return data.some((p) => p.id === DEMO_ADMIN_ID && p.username === DEMO_ADMIN_USERNAME)
    ? "demo"
    : "other";
}

/**
 * Run SQL (a whole file, or statements) on the target in one session, so the seed's
 * temporary helper functions and its transaction work as they do in `supabase db reset`.
 * Hosted connections use TLS, checked against Supabase's CA when SUPABASE_DB_CA_FILE
 * points at it (Database settings → SSL configuration → Download certificate).
 */
export async function runSql(target, { file, sql }) {
  const text = file ? readFileSync(file, "utf8") : sql;
  const caFile = process.env.SUPABASE_DB_CA_FILE;
  const ssl = target.local
    ? false
    : caFile
      ? { ca: readFileSync(caFile, "utf8") }
      : { rejectUnauthorized: false };
  if (!target.local && !caFile) {
    console.warn("Note: SUPABASE_DB_CA_FILE not set; the connection is encrypted but unverified.");
  }
  const client = new pg.Client({
    connectionString: target.local ? LOCAL_DB_URL : target.dbUrl,
    ssl,
  });
  await client.connect();
  try {
    await client.query(text);
  } catch (e) {
    throw new Error(
      `SQL failed${file ? ` in ${file}` : ""}: ${e instanceof Error ? e.message : e}`,
    );
  } finally {
    await client.end();
  }
}
