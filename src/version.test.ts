import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getVersion } from "./version.js";

describe("getVersion", () => {
  it("package.jsonのversionと一致する", () => {
    const pkg = JSON.parse(
      readFileSync(new URL("../package.json", import.meta.url), "utf-8"),
    ) as { version: string };
    expect(getVersion()).toBe(pkg.version);
  });
});
