// Input is Open Food Facts product JSON lines, one product per row.
import { createInterface } from "node:readline";
import { validCode, readProduct } from "../src/barcode.ts";
import { validProduct } from "../src/custom.ts";
import { writeFileSync } from "node:fs";
const codes = {},
  countries = { "en:australia": 0, "en:brazil": 0, "en:new-zealand": 0 };
for await (const row of createInterface({ input: process.stdin })) {
  const raw = JSON.parse(row);
  const tags = Object.keys(countries).filter((c) =>
    raw.countries_tags?.includes(c),
  );
  if (!tags.length || !validCode(raw.code) || !raw.product_name?.trim())
    continue;
  const p = readProduct(raw.code, raw);
  if (!p || p.liquid || !validProduct(p) || p.kcal === undefined) continue;
  const code = p.code.padStart(14, "0");
  if (codes[code]) continue;
  codes[code] = [p.name, p.kcal, p.protein, p.fat, p.carbs, p.serving ?? null];
  tags.forEach((t) => countries[t]++);
}
const metadata = {
  source: "Open Food Facts contributors",
  license: "https://opendatacommons.org/licenses/odbl/1-0/",
  dataset:
    "https://huggingface.co/datasets/openfoodfacts/product-database/tree/e826c208d259283d15f85a037b047625372e7441",
  fields: ["name", "kcal", "protein_g", "fat_g", "carbs_g", "serving_g"],
  basis: "100 g",
  countries,
};
console.log(
  Object.keys(codes).length,
  Object.values(codes).filter((r) => r[5]).length,
  countries,
);
writeFileSync(
  "public/products.json",
  JSON.stringify({ metadata, codes }) + "\n",
);
