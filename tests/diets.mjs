import { test } from "node:test";
import assert from "node:assert/strict";
import { matching, groupFor, compatible, catalog } from "../src/catalog.ts";
import { recipes } from "../src/food.ts";
import { day, demo, calculate, sum } from "../src/plan.ts";
test("Every slot has several compatible meals in all diets", () => {
  for (const diet of [0, 1, 2])
    for (const count of [3, 4, 5, 6]) {
      const profile = { ...demo, diet, count };
      const week = Array.from({ length: 7 }, (_, i) => day(profile, i));
      for (const list of week) {
        assert.equal(list.length, count);
        assert.ok(Math.abs(sum(list)[0] - calculate(profile).target[0]) < 45);
        for (const m of list) {
          assert.ok(catalog[m.id].groups.includes(groupFor(m.i)));
          assert.ok(compatible(m.id, diet));
          const names = Object.keys(recipes[m.id].ingredients).join(" ");
          if (diet > 0) assert.doesNotMatch(names, /Frango|Tilápia|Patinho/i);
          if (diet === 2)
            assert.doesNotMatch(names, /Ovo|Cottage|Iogurte|Whey/i);
        }
      }
      for (let i = 0; i < count; i++)
        assert.ok(new Set(week.map((list) => list[i].id)).size >= 4);
    }
});
test("Vegan plans ignore incompatible saved choices, including in repeat mode", () => {
  const x = { ...demo, diet: 2, repeat: true };
  for (let i = 0; i < 7; i++)
    for (const item of day(x, i, { "0-0": 0, "0-2": 7, "0-4": 10 }))
      assert.ok(compatible(item.id, 2));
  assert.deepEqual(matching(2, 0, [7, 9]), [12, 155]);
  assert.deepEqual(matching(1, 0, [6, 7]), [0, 50]);
  assert.deepEqual(matching(2, -1, [6]), []);
});

test("Everything, no beef and no seafood use the correct ingredient exclusions", () => {
  assert.equal(matching(0, -1).length, recipes.length);
  for (const [diet, banned] of [
    [4, /Patinho/],
    [5, /Salmão|Tilápia|Atum|Camarão|hoki/],
  ]) {
    for (const [id, r] of recipes.entries())
      assert.equal(
        compatible(id, diet),
        !banned.test(Object.keys(r.ingredients).join(" ")),
      );
  }
});

import { preferredFirst } from "../src/catalog.ts";
test("Food preferences rank matching recipes without dropping allowed alternatives", () => {
  const ids = matching(4, -1);
  assert.deepEqual(preferredFirst(ids, []), ids);
  const sorted = preferredFirst(ids, [4, 16]);
  assert.equal(sorted.length, ids.length);
  assert.ok(sorted.includes(48) && !sorted.includes(49));
  assert.ok(
    catalog[sorted[0]].tags.includes(4) && catalog[sorted[0]].tags.includes(16),
  );
  assert.deepEqual(
    sorted.filter(
      (i) => catalog[i].tags.includes(4) && catalog[i].tags.includes(16),
    ),
    ids.filter(
      (i) => catalog[i].tags.includes(4) && catalog[i].tags.includes(16),
    ),
  );
});

import { proteinFirst } from "../src/catalog.ts";
import { nutrients } from "../src/food.ts";
test("Filtered servings sort by displayed protein with stable ties", () => {
  for (const digits of [0, 1]) {
    const ids = matching(0, -1);
    const grams = id => Number(nutrients(recipes[id].ingredients)[1].toLocaleString("en-US", { maximumFractionDigits: digits }));
    const expected = [...ids].sort((a,b) => grams(b) - grams(a));
    assert.deepEqual(proteinFirst(ids, [], digits), expected);
    assert.deepEqual(proteinFirst(ids, [16], digits).map(grams), expected.map(grams));
    assert.deepEqual(ids, matching(0, -1));
  }
});
