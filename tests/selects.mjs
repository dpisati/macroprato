import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
test("All select boxes use the shared Select primitive", () => {
  for (const path of readdirSync("src", { recursive: true }).filter((file) =>
    /\.([jt]sx)$/.test(file),
  )) {
    const source = readFileSync("src/" + path, "utf8");
    assert.doesNotMatch(source, /<(?:select|MultiSelect)\b/, path);
    if (/<Select\b/.test(source)) {
      assert.match(
        source,
        /import\s*\{[^}]*\bSelect\b[^}]*\}\s*from\s*["'][.\/]+ui["']/,
        path,
      );
    }
  }
});

test("All dialogs use the shared Modal frame", () => {
  for (const path of readdirSync("src", { recursive: true }).filter(
    (file) => file.endsWith(".tsx") && file !== "ui/modal.tsx",
  )) {
    assert.doesNotMatch(
      readFileSync("src/" + path, "utf8"),
      /<(?:dialog|Dialog\.Content)\b/,
      path,
    );
  }
});
