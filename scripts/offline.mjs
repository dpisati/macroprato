import { readFileSync, writeFileSync } from "node:fs";
const build = readFileSync(".next/BUILD_ID", "utf8").trim();
writeFileSync(
  "public/sw.js",
  readFileSync("scripts/sw.template.js", "utf8").replace("__BUILD__", build),
);
