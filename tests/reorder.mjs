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

import { moveSlot, fillPlan, revise } from "../src/calendar.ts";
import { distribution, dailyCounts } from "../src/plan.ts";
import { matching, groupFor, compatible, tags } from "../src/catalog.ts";

test("Daily counts preserve old plans and distinguish equal totals", () => {
  assert.deepEqual(dailyCounts(demo, 0), { mains: 3, snacks: 1 });
  const profile = {
    ...demo,
    ...distribution([3, 2, 1, 2, 3, 3, 2], [2, 3, 0, 1, 0, 3, 2]),
  };
  const monday = emptyDay(profile, "2027-01-04");
  const tuesday = emptyDay(profile, "2027-01-05");
  assert.deepEqual(
    monday.meals.map((m) => m.i),
    [0, 1, 2, 3, 4],
  );
  assert.deepEqual(
    tuesday.meals.map((m) => m.i),
    [1, 2, 3, 4, 5],
  );
  for (let diet = 0; diet < 6; diet++) {
    const x = { ...profile, diet };
    const plan = fillPlan(tuesday, x, [], 4);
    for (const m of plan.meals) {
      assert.ok(compatible(m.id, diet));
      assert.ok(matching(diet, groupFor(m.i)).includes(m.id));
    }
  }
  for (const plan of [monday, tuesday])
    assert.equal(
      plan.meals.reduce((n, m) => n + m.percent, 0),
      100,
    );
});
test("Moving a whole slot carries its time and portion and survives profile changes", () => {
  const plan = fillPlan(emptyDay(demo), demo, [], 0);
  Object.assign(plan.meals[2], { time: "10:00", remind: true });
  const moved = moveSlot(plan, 3, 0);
  assert.equal(moved.meals[0], plan.meals[2]);
  assert.deepEqual(
    plan.meals.map((m) => m.i),
    [0, 2, 3, 4],
  );
  const key = "2027-01-04";
  assert.deepEqual(
    revise({ [key]: moved }, demo, key)[key].meals.map((m) => m.i),
    [3, 0, 2, 4],
  );
});
test("Snack filters respect vegan and animal ingredient boundaries", () => {
  const animal = tags.findIndex((t) => t[0] === "Animal-based snacks");
  assert.ok(matching(0, 1, [animal]).includes(140));
  assert.equal(matching(2, 1, [animal]).length, 0);
  assert.ok(matching(2, 1, [animal + 1]).includes(119));
});

test("Up to six mains and three snacks stay distinct, including in backups", async () => {
  const { day, labels } = await import("../src/plan.ts");
  const { extraSlot } = await import("../src/calendar.ts");
  const { readBackup, encodeBackup } = await import("../src/backup.ts");
  for (const mains of [4, 5, 6]) for (const snacks of [0, 1, 2, 3]) {
    const counts = distribution(Array(7).fill(mains), Array(7).fill(snacks));
    const profile = { ...demo, ...counts };
    const schedule = emptyDay(profile);
    assert.equal(schedule.meals.length, mains + snacks);
    assert.equal(schedule.meals.filter(m => groupFor(m.i) === 1).length, snacks);
    assert.equal(schedule.meals.reduce((sum, m) => sum + m.percent, 0), 100);
    assert.equal(extraSlot(schedule) === undefined, mains + snacks === 9);
    assert.ok(day(profile, 0).every(m => labels[m.i] && m.id >= 0));
    const filled = fillPlan(schedule, profile, [], 0);
    assert.ok(filled.meals.every(m => m.id >= 0));
    const data = { ...counts, profile, calendar: {"2027-01-04": filled}, swaps: {}, favs: [] };
    assert.deepEqual(JSON.parse(readBackup(encodeBackup(data)).raw), JSON.parse(JSON.stringify(data)));
  }
});
