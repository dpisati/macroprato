import test from "node:test";
import assert from "node:assert/strict";
import { validCode, readProduct } from "../src/barcode.ts";
const code = "3017620422003";
test("Check GTIN and returned product identity", () => {
  for (const id of [code, "96385074", "036000291452", "0" + code])
    assert.ok(validCode(id));
  for (const id of ["3017620422004", "00000000", "123", "1234567!"])
    assert.ok(!validCode(id));
  assert.equal(readProduct(code, { code: "96385074" }), null);
});
test("Normalize weighed portions without inventing missing or liquid nutrients", () => {
  const item = {
    code,
    serving_quantity: 50,
    serving_quantity_unit: "g",
    nutriments: { proteins_serving: 12, fat_100g: 0, "energy-kj_100g": 418.4 },
  };
  const p = readProduct(code, item);
  assert.equal(p.protein, 24);
  assert.equal(p.kcal, 100);
  assert.equal(p.fat, 0);
  assert.equal(p.carbs, undefined);
  assert.equal(
    readProduct(code, { ...item, serving_quantity_unit: "ml" }).protein,
    undefined,
  );
});
import { fromCatalog } from "../src/productCatalog.ts";
import { readFileSync } from "node:fs";
test("Verified local catalog supports equivalent GTINs and rejects incomplete records", () => {
  const { codes } = JSON.parse(readFileSync("public/products.json", "utf8"));
  assert.ok(Object.keys(codes).length > 1000);
  for (const code of Object.keys(codes)) assert.ok(fromCatalog(code, codes));
  assert.equal(fromCatalog("9400547001811", codes).serving, 210);
  assert.equal(fromCatalog("09300462103051", codes).kcal, 70);
  assert.equal(fromCatalog("7891000001516", codes).protein, 9.7);
  assert.equal(
    fromCatalog("7891000001516", {
      "07891000001516": ["test", 0, -1, 0, 0, 20],
    }),
    undefined,
  );
});
test("Only unambiguous gram weights supply missing serving sizes", () => {
  const read = (serving_size) =>
    readProduct(code, {
      code,
      serving_size,
      nutriments: { proteins_serving: 5 },
    });
  assert.equal(read("1 bar (12,5 g)").protein, 40);
  assert.equal(read("1 bar").serving, undefined);
  assert.equal(read("25 g or 50 g").serving, undefined);
  assert.equal(read("100 ml").liquid, true);
});
