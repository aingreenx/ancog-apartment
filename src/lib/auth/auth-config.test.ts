import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

// Supabase Auth settings that the app's own forms rely on (audit M2). The same two
// settings must be set in the production dashboard (docs/deploy.md, step 2).
const path = fileURLToPath(new URL("../../../supabase/config.jsonc", import.meta.url));
const { config, error } = ts.parseConfigFileTextToJson(path, readFileSync(path, "utf8"));

describe("supabase/config.jsonc auth", () => {
  it("parses", () => {
    expect(error).toBeUndefined();
  });

  it("requires passwords of at least 8 characters, like the app's forms", () => {
    expect(config.auth.minimum_password_length).toBeGreaterThanOrEqual(8);
  });

  it("requires a recent sign-in (or re-authentication) to change a password", () => {
    expect(config.auth.email.secure_password_change).toBe(true);
  });
});
