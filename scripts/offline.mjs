import { readdirSync, readFileSync, writeFileSync } from "node:fs";
const decoder = readdirSync(".next/static/chunks")
  .filter(
    (file) =>
      file.endsWith(".js") &&
      readFileSync(".next/static/chunks/" + file, "utf8").includes(
        "BrowserMultiFormatOneDReader",
      ),
  )
  .map((file) => "/_next/static/chunks/" + file);
const build = readFileSync(".next/BUILD_ID", "utf8").trim();
const manifest = JSON.parse(
  readFileSync("public/manifest.webmanifest", "utf8"),
);
writeFileSync(
  "public/sw.js",
  readFileSync("scripts/sw.template.js", "utf8")
    .replace("__BUILD__", build)
    .replace('"__SCANNER__"', JSON.stringify(decoder).slice(1, -1))
    .replace(
      '"__INSTALL_ICONS__"',
      JSON.stringify(manifest.icons.map((icon) => icon.src)).slice(1, -1),
    )
    .replace(
      '"__MEALS__"',
      JSON.stringify(
        readdirSync("public/meals")
          .filter((f) => f.endsWith(".webp"))
          .map((f) => "/meals/" + f),
      ).slice(1, -1),
    ),
);
