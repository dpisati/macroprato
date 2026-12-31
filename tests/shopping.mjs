import { test } from "node:test";
import assert from "node:assert/strict";
import { shopping, shoppingName } from "../src/shopping.ts";
import { prep } from "../src/prep.ts";
import { emptyDay, editMeal } from "../src/calendar.ts";
import { demo } from "../src/plan.ts";
test("Buy trimmed raw or dry quantities after summing, preserve prepared weights without conversion", () => {
  const dates = ["2026-12-29", "2027-01-01"];
  const rows = shopping(
    {
      "Arroz cozido": 286,
      "Penne cozido": 270,
      "Patinho magro cozido": 74,
      "Grão-de-bico cozido": 120,
    },
    dates,
  );
  assert.deepEqual(
    rows.map((a) => a.buy),
    [100, 100, 100, 120],
  );
  assert.equal(rows[3].factor, undefined);
  const plan = editMeal(emptyDay(demo), 2, 6);
  const report = prep(
    Object.fromEntries(dates.map((k) => [k, plan])),
    dates,
    [],
  );
  const rice = shopping(report.totals, dates).find(
    (r) => r.ingredient === "Arroz cozido",
  );
  assert.equal(
    rice.buy,
    Math.ceil((2 * plan.meals[1].ingredients["Arroz cozido"]) / 2.86),
  );
  const check = { [rice.key]: rice.grams };
  const [changed] = shopping({ "Arroz cozido": 1 }, dates);
  assert.notEqual(check[changed.key], changed.grams);
  assert.equal(
    shopping(report.totals, dates.toReversed()).find(
      (r) => r.ingredient === "Arroz cozido",
    ).key,
    rice.key,
  );
});

import { approximateUnits } from "../src/shopping.ts";
test("Purchase counts round up after summing and converting weights", () => {
  assert.equal(approximateUnits("Ovo sem casca", 101, true).text, "≈ 3 un.");
  assert.equal(approximateUnits("Pão integral", 56, false).text, "≈ 2 slices");
  assert.equal(approximateUnits("Cenoura", 78, false).count, 1);
  assert.equal(approximateUnits("Arroz cozido", 500, true), null);
});

test("Shopping labels keep egg preparation details out of the grocery name", () => {
  const translate = name => name;
  assert.equal(shoppingName("Ovo sem casca", false, translate), "Eggs");
  assert.equal(shoppingName("Ovo sem casca", true, translate), "Ovos");
  assert.equal(shoppingName("Clara de ovo", false, () => "Egg white"), "Egg white");
});
