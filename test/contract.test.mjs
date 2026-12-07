import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("emitted data contract declares the dashboard models", () => {
  const text = readFileSync(
    new URL("../prisma/contract.json", import.meta.url),
    "utf8",
  );
  assert.ok(text.includes('"Project"'), "contract.json names Project");
  assert.ok(text.includes('"ProgressEntry"'), "contract.json names ProgressEntry");
});
