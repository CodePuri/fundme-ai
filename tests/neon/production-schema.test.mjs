import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

test("all required Neon migration files (001 through 004) exist with non-empty DDL", () => {
  const migrations = [
    "database/neon/001-bootstrap.sql",
    "database/neon/001-schema.sql",
    "database/neon/001-seed.sql",
    "database/neon/001-privileges.sql",
    "database/neon/002-onboarding-owner-key.sql",
    "database/neon/003-assessment-token-ownership.sql",
    "database/neon/004-operating-proof.sql",
  ];

  for (const file of migrations) {
    assert.equal(existsSync(file), true, `File ${file} must exist`);
    const content = readFileSync(file, "utf8");
    assert.ok(content.length > 50, `File ${file} must contain valid SQL statements`);
  }
});
