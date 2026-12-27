import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, sum } from "../src/plan.ts";
import { balance, distance } from "../src/balance.ts";
import { editMeal, emptyDay, fillPlan } from "../src/calendar.ts";
import { matching, compatible, catalog } from "../src/catalog.ts";
import { recipes, nutrients } from "../src/food.ts";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const x = { ...demo, count: 3 };
test("Toast, potato chicken and ground beef wraps hit demo macros without changing recipes", () => {
  const day = [47, 48, 49].reduce(
    (v, id, i) => editMeal(v, i * 2, id),
    emptyDay(x),
  );
  const n = balance(day, x, day.target, false);
  assert.deepEqual(
    n.meals.map((m) => m.id),
    [47, 48, 49],
  );
  assert.deepEqual(sum(n.meals).map(Math.round), day.target.map(Math.round));
  for (const m of n.meals) assert.deepEqual(m.total, nutrients(m.ingredients));
});
test("Replacement improves day without changing eaten meals or times", () => {
  const day = [0, 0, 0].reduce(
    (v, id, i) => editMeal(v, i * 2, id, true),
    emptyDay(x),
  );
  day.meals[0].eaten = true;
  day.meals[2].time = "19:10";
  const was = structuredClone(day);
  const n = balance(day, x, day.target, true);
  assert.deepEqual(day, was);
  assert.deepEqual(n.meals[0], day.meals[0]);
  assert.equal(n.meals[2].time, "19:10");
  assert.ok(n.meals.some((m) => m.id !== 0));
  assert.ok(
    distance(sum(n.meals), day.target) < distance(sum(day.meals), day.target),
  );
});
test("One or two meals and all diets respect ingredient restrictions", () => {
  for (const diet of [0, 1, 2, 3]) {
    for (const count of [1, 2]) {
      const profile = { ...demo, diet, count };
      const day = fillPlan(emptyDay(profile), profile, [6], 3);
      assert.equal(day.meals.length, count);
      assert.ok(day.meals.every((m) => compatible(m.id, diet)));
    }
    for (const id of matching(diet, -1)) {
      const keys = Object.keys(recipes[id].ingredients).join(" ");
      if (diet) assert.doesNotMatch(keys, /Patinho|Frango/);
      if (diet === 1 || diet === 2)
        assert.doesNotMatch(keys, /Salmão|Tilápia|Camarão|Atum/);
      if (diet === 2)
        assert.doesNotMatch(keys, /Ovo|Clara|Cottage|Whey|Iogurte/);
    }
  }
});
test("Source, credits, macros and photo files for each recipe", () => {
  const photos = JSON.parse(readFileSync("src/photos.json"));
  for (const items of [
    recipes.map((r) => r.slug),
    recipes.map((r) => r.title),
    photos.map((p) => p.source),
    recipes.map((r, i) =>
      createHash("sha256")
        .update(readFileSync("public/meals/" + i + ".webp"))
        .digest("hex"),
    ),
  ])
    assert.equal(new Set(items).size, recipes.length);
  recipes.forEach((r, i) => {
    assert.ok(nutrients(r.ingredients).every(Number.isFinite));
    assert.ok(catalog[i].groups.length);
    assert.ok(photos[i].link && photos[i].credit);
  });
});
