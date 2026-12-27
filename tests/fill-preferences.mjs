import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, sum, calculate } from "../src/plan.ts";
import {
  emptyDay,
  fillPlan,
  editMeal,
  staleSuggestions,
} from "../src/calendar.ts";
import { catalog, compatible } from "../src/catalog.ts";
test("A week of preferences and favourites never overrides any dietary exclusion", () => {
  for (const diet of [1, 2, 3, 4, 5]) {
    const x = { ...demo, diet, likes: [2, 3, 4, 6] };
    const banned = catalog
      .filter((r) => !compatible(r.id, diet))
      .map((r) => r.id);
    for (let seed = 1; seed <= 7; seed++) {
      const plan = fillPlan(emptyDay(x), x, banned, seed);
      assert.ok(plan.meals.every((m) => compatible(m.id, diet)));
    }
  }
});
test("A preference change after reload refreshes only automatic suggestions", () => {
  const chicken = { ...demo, likes: [4] },
    fish = { ...demo, likes: [2] };
  const first = fillPlan(emptyDay(chicken), chicken, [7], 42);
  assert.ok(first.meals.every((m) => catalog[m.id].tags.includes(4)));
  const saved = editMeal(JSON.parse(JSON.stringify(first)), 2, 0);
  saved.meals[0].eaten = true;
  assert.ok(staleSuggestions(saved, fish));
  const updated = fillPlan(saved, fish, [7], 42);
  assert.deepEqual(updated.meals.slice(0, 2), saved.meals.slice(0, 2));
  assert.ok(
    updated.meals.slice(2).every((m) => catalog[m.id].tags.includes(2)),
  );
  assert.ok(!staleSuggestions(updated, fish));
});
test("Current custom carb budgets include existing portions, even with conflicting favourites", () => {
  for (const config of [
    { pattern: 2, carbGrams: 12 },
    { pattern: 3, carbGrams: 100 },
    { macroShares: [20, 15, 65] },
  ]) {
    const x = { ...demo, ...config };
    const plan = fillPlan(emptyDay(demo), x, [0, 7], 1);
    assert.deepEqual(plan.target, calculate(x).target);
    assert.ok(sum(plan.meals)[2] <= plan.target[2]);
    if (x.pattern === 2) {
      assert.ok(plan.meals.some((m) => m.id < 0));
      const manual = editMeal(emptyDay(demo), 0, 0);
      assert.deepEqual(fillPlan(manual, x, [0], 2).meals, manual.meals);
    }
  }
});
test("Mediterranean suggestions favour compatible fish and legumes and honour a matching favourite", () => {
  const x = { ...demo, pattern: 1 };
  const day = fillPlan(emptyDay(x), x, [7], 42);
  assert.ok(day.meals.some((m) => m.id === 7));
  assert.ok(
    day.meals.every((m) =>
      catalog[m.id].tags.some((t) => [2, 12, 13, 22].includes(t)),
    ),
  );
});
import { clearMeals, duplicateMeal } from "../src/calendar.ts";
test("Variety avoids weekly repeats while favorites first prioritizes compatible saved dishes", () => {
  const makeWeek = (mode) => {
    const usage = new Map();
    for (let i = 0; i < 7; i++) {
      const result = fillPlan(
        emptyDay(demo),
        demo,
        [0, 7, 12],
        30 + i,
        mode,
        usage,
      );
      for (const m of result.meals) {
        assert.ok(m.id >= 0);
        usage.set(m.id, (usage.get(m.id) || 0) + 1);
      }
    }
    return usage;
  };
  const variety = makeWeek("variety"),
    favs = makeWeek("favorites");
  assert.ok(variety.size > favs.size);
  assert.ok((favs.get(7) || 0) > (variety.get(7) || 0));
  const restricted = { ...demo, diet: 2, pattern: 3, carbGrams: 100 };
  for (const mode of ["variety", "favorites"]) {
    const result = fillPlan(
      emptyDay(restricted),
      restricted,
      [0, 7, 12],
      30,
      mode,
    );
    assert.ok(
      result.meals.every((m) => m.id < 0 || compatible(m.id, restricted.diet)),
    );
    assert.ok(sum(result.meals)[2] <= 100);
  }
});
test("Bulk clear can preserve manual choices, always keeps eaten meals and drops cleared extras", () => {
  const base = fillPlan(emptyDay(demo), demo, [], 1);
  const plan = duplicateMeal(editMeal(base, 0, 0), 0);
  const eaten = plan.meals.find((m) => !m.manual);
  eaten.eaten = true;
  const suggestions = clearMeals(plan, true),
    all = clearMeals(plan);
  assert.equal(suggestions.meals.filter((m) => m.manual).length, 2);
  assert.deepEqual(
    all.meals.filter((m) => m.id >= 0),
    [eaten],
  );
  assert.equal(all.meals.length, base.meals.length);
  assert.ok(plan.meals.every((m) => m.id >= 0));
});
