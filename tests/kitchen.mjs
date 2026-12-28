import test from "node:test";
import assert from "node:assert/strict";
import { boxKey, prep, stages } from "../src/prep.ts";
import { shopping, purchaseStatus } from "../src/shopping.ts";
import { emptyDay, editMeal } from "../src/calendar.ts";
import { demo } from "../src/plan.ts";
const dates = ["2027-01-04", "2027-01-05"];
const calendar = {
  [dates[0]]: editMeal(editMeal(emptyDay(demo), 2, 6), 4, 11),
  [dates[1]]: editMeal(emptyDay(demo), 2, 8),
};
test("Shared chicken base, separate finishing cuts, one selected serving excluded", () => {
  const r = prep(calendar, dates, []);
  for (const pt of [true, false]) {
    const result = stages(r.batches, pt);
    assert.deepEqual(
      Object.fromEntries(result.map((s) => [s.food, s.total])),
      r.totals,
    );
    const chicken = result.filter((s) => s.food === "Frango cozido");
    assert.equal(chicken.length, 1);
    assert.deepEqual(
      chicken[0].parts.map((p) => [p.method, p.uses.length, p.total]),
      [
        ["dice", 2, 169],
        ["shred", 1, 36],
      ],
    );
    const reduced = prep(calendar, dates, [], false, [
      boxKey(dates[0], r.boxes[0].meal),
    ]);
    assert.equal(reduced.totals["Frango cozido"], 105);
    assert.equal(reduced.boxes.length, 2);
    assert.equal(reduced.totals["Arroz cozido"], undefined);
  }
});
test("Only additional raw grams are outstanding and a new period starts clean", () => {
  const row = (n) => shopping({ "Frango cozido": n }, dates)[0];
  const status = (n, c = {}, start = dates[0]) =>
    purchaseStatus(row(n), c, start);
  const checks = { [status(105).key]: 105 };
  assert.equal(status(205, checks).more, 121);
  assert.equal(status(205, checks).done, false);
  assert.equal(status(100, checks).done, true);
  assert.equal(status(100, checks, dates[1]).done, false);
  assert.equal(status(105, { [row(105).key]: 105 }).done, true);
});
test("Keep distinct ingredient states and incompatible carrot cuts separate", () => {
  const groups = stages(
    [
      { id: 4, totals: { Cenoura: 18, "Batata cozida": 60 }, boxes: [] },
      { id: 15, totals: { Cenoura: 25, "Batata crua": 70 }, boxes: [] },
    ],
    true,
  );
  assert.equal(groups.length, 3);
  assert.deepEqual(
    groups.find((g) => g.food === "Cenoura").parts.map((p) => p.method),
    ["grate", "sticks"],
  );
});

test("Ingredient columns keep mass independent of household estimates", async () => {
  const { ingredientMeasures } = await import("../src/measure.ts");
  assert.deepEqual(ingredientMeasures("Ovo sem casca", 100, true), {
    mass: "100 g",
    household: "≈ 2 un.",
  });
  assert.deepEqual(ingredientMeasures("Leite integral", 103, false), {
    mass: "103 g",
    household: "≈ 100 mL",
  });
  assert.deepEqual(ingredientMeasures("Aveia", 45, false), {
    mass: "45 g",
    household: "",
  });
});
