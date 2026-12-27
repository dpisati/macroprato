import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyDay, editMeal, addExtra, reorderMeal } from "../src/calendar.ts";
import { demo, sum } from "../src/plan.ts";
test("Swap the actual snack and lunch without rescaling or moving their times", () => {
  const plan = editMeal(editMeal(emptyDay({ ...demo, count: 6 }), 1, 0), 2, 6);
  Object.assign(plan.meals[1], { time: "10:30", remind: true, manual: false });
  const original = structuredClone(plan);
  const moved = reorderMeal(plan, 1, 2);
  assert.deepEqual(plan, original);
  assert.deepEqual(moved.meals[1], {
    ...plan.meals[1],
    id: 6,
    total: plan.meals[2].total,
    ingredients: plan.meals[2].ingredients,
    manual: true,
  });
  assert.equal(moved.meals[2].manual, false);
  assert.deepEqual(sum(moved.meals), sum(plan.meals));
  assert.deepEqual(reorderMeal(moved, 2, 1), plan);
});
test("Move an extra meal into an empty slot and protect eaten entries", () => {
  const plan = addExtra(emptyDay({ ...demo, count: 3 }), 0, demo, false);
  const extra = plan.meals.find((m) => m.extra);
  const moved = reorderMeal(plan, extra.i, 2);
  assert.equal(moved.meals.length, 3);
  assert.equal(moved.meals.find((m) => m.i === 2).id, 0);
  assert.deepEqual(sum(moved.meals), sum(plan.meals));
  assert.equal(reorderMeal(plan, 0, 2), plan);
  assert.equal(reorderMeal(plan, extra.i, 99), plan);
  plan.meals.find((m) => m.i === 2).eaten = true;
  assert.equal(reorderMeal(plan, extra.i, 2), plan);
  extra.eaten = true;
  assert.equal(reorderMeal(plan, extra.i, 0), plan);
});
