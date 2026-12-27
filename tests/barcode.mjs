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
