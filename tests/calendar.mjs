import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, sum, distribution } from "../src/plan.ts";
import {
  emptyDay,
  removeVacancy,
  duplicateMeal,
  fillPlan,
  editMeal,
  revise,
  migrate,
  copyDay,
  dateKey,
  offsetDate,
} from "../src/calendar.ts";
import { compatible } from "../src/catalog.ts";
test("Dates cross a local year boundary and legacy swaps migrate once", () => {
  const monday = new Date(2026, 11, 28, 12);
  assert.equal(dateKey(offsetDate(monday, 5)), "2027-01-02");
  const old = migrate(monday, demo, { "0-0": 2 }, "2026-12-31", true);
  assert.equal(old["2026-12-28"].meals[0].id, 2);
  const before = structuredClone(old);
  const next = revise(old, { ...demo, weight: 72, diet: 2 }, "2026-12-31");
  assert.deepEqual(old, before);
  assert.deepEqual(next["2026-12-28"], old["2026-12-28"]);
  assert.ok(
    next["2027-01-01"].meals.every((m) => m.id < 0 || compatible(m.id, 2)),
  );
});
test("Fill uses residual energy, diet and preferences without overwriting manual choices", () => {
  for (const diet of [0, 1, 2]) {
    const x = { ...demo, diet, likes: [7] };
    const blank = emptyDay(x);
    const partial = editMeal(blank, 2, 16);
    const planned = fillPlan(partial, x, [12], 42);
    assert.deepEqual(planned.meals[1], partial.meals[1]);
    assert.ok(planned.meals.every((m) => compatible(m.id, diet)));
    assert.ok(Math.abs(sum(planned.meals)[0] - planned.target[0]) < 30);
    assert.deepEqual(fillPlan(planned, x, [], 43), planned);
    assert.equal(blank.meals[1].id, -1);
  }
});
test("A one-time copy keeps eaten portions and never copies consumption status", () => {
  const src = fillPlan(emptyDay(demo), demo, [], 5);
  src.meals[0].eaten = true;
  const dest = editMeal(emptyDay(demo), 2, 7);
  dest.meals[1].eaten = true;
  const { plan, count } = copyDay(src, dest, 0);
  assert.equal(count, 3);
  assert.deepEqual(plan.meals[1], dest.meals[1]);
  assert.equal(plan.meals[0].eaten, false);
  assert.equal(plan.meals[0].id, src.meals[0].id);
  assert.equal(dest.meals[0].id, -1);
});

test("Extra meal preserves existing portions and can be removed", async () => {
  const { addExtra, extraSlot } = await import("../src/calendar.ts");
  const plan = editMeal(emptyDay({ ...demo, count: 3 }), 2, 7);
  const next = addExtra(plan, 0, demo, true);
  assert.equal(next.meals.length, 4);
  assert.deepEqual(
    next.meals.find((m) => m.i === 2),
    plan.meals.find((m) => m.i === 2),
  );
  assert.deepEqual(editMeal(next, extraSlot(plan), -1), plan);
  assert.equal(extraSlot(emptyDay({ ...demo, count: 6 })), 6);
});
test("Fruit matches ingredients in English and Portuguese", async () => {
  const { recipeQuery } = await import("../src/search.ts");
  const { recipes } = await import("../src/food.ts");
  for (const word of ["fruit", "fruits", "fruta", "frutas"])
    recipes.forEach((r, id) =>
      assert.equal(
        recipeQuery(word)(id),
        Object.keys(r.ingredients).some((k) =>
          [
            "Banana",
            "Morango",
            "Mirtilo",
            "Manga",
            "Limão",
            "Abacate",
            "Granola de cacau e framboesa",
            "Pão de banana",
            "Muffin de mirtilo",
            "Maçã",
            "Laranja",
            "Uva",
            "Kiwi",
          ].includes(k),
        ),
      ),
    );
});

test("Duplicating uses the adjusted serving once without copying consumption or reminders", () => {
  const plan = editMeal(emptyDay(demo), 0, 0);
  const meal = plan.meals[0];
  Object.assign(meal, { eaten: true, time: "08:00", remind: true });
  const copy = duplicateMeal(plan, 0);
  const added = copy.meals.find((m) => m.extra);
  assert.deepEqual(added.ingredients, meal.ingredients);
  assert.notEqual(added.ingredients, meal.ingredients);
  assert.deepEqual(added.total, meal.total);
  assert.ok(!added.eaten && !added.remind && !added.time && added.manual);
  assert.equal(plan.meals.length + 1, copy.meals.length);
  const full = fillPlan(
    emptyDay({ ...demo, ...distribution(Array(7).fill(6), Array(7).fill(3)) }),
    { ...demo, ...distribution(Array(7).fill(6), Array(7).fill(3)) },
    [],
    42,
  );
  assert.equal(duplicateMeal(full, 0), full);
});

test("Remove only the chosen vacancy, preserving meals and at least one slot", () => {
  const plan = editMeal(emptyDay({ ...demo, count: 3 }), 0, 3);
  const [first, second, third] = plan.meals;
  assert.equal(removeVacancy(plan, first.i), plan);
  assert.equal(removeVacancy(plan, 99), plan);
  assert.deepEqual(removeVacancy(plan, second.i).meals, [first, third]);
  const single = { ...plan, meals: [third] };
  assert.equal(removeVacancy(single, third.i), single);
});
