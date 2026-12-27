import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyDay, editMeal, revise, fillPlan } from "../src/calendar.ts";
import { demo, weekCounts } from "../src/plan.ts";
import { recipes } from "../src/food.ts";
import { translator } from "../src/i18n.ts";
const keys = Array.from(
  { length: 7 },
  (_, i) => "2027-01-" + String(i + 4).padStart(2, "0"),
);
test("All weekly totals distribute complete daily targets across 3–6 available slots", () => {
  for (let weekly = 21; weekly <= 42; weekly++) {
    const x = { ...demo, weekly };
    const plans = keys.map((date) => emptyDay(x, date));
    assert.equal(plans.flatMap((p) => p.meals).length, weekly);
    assert.deepEqual(
      plans.map((p) => p.meals.length),
      weekCounts(weekly),
    );
    for (const plan of plans) {
      assert.ok(plan.meals.length >= 3 && plan.meals.length <= 6);
      plan.target.forEach((v, i) =>
        assert.ok(
          Math.abs(plan.meals.reduce((n, m) => n + m.aim[i], 0) - v) < 0.001,
        ),
      );
    }
  }
});
test("Weekly reductions preserve history, manual meals and consumed portions", () => {
  const old = editMeal(editMeal(emptyDay({ ...demo, count: 6 }), 5, 3), 2, 6);
  old.meals[5].time = "22:15";
  old.meals[2].eaten = true;
  const cal = { [keys[0]]: old, [keys[1]]: structuredClone(old) };
  const x = { ...demo, weekly: 21 };
  const result = revise(cal, x, keys[1]);
  assert.deepEqual(result[keys[0]], old);
  const next = fillPlan(result[keys[1]], x, [], 1);
  assert.equal(next.meals.length, 3);
  assert.deepEqual(
    next.meals.find((m) => m.i === 2),
    old.meals[2],
  );
  assert.equal(next.meals.find((m) => m.i === 5).id, 3);
  assert.equal(next.meals.find((m) => m.i === 5).time, "22:15");
});
test("Bilingual short instructions retain temperature and soaking time", () => {
  for (const r of recipes) {
    const en = translator(false)(r.steps);
    assert.notEqual(en, r.steps);
    assert.equal(en.split(". ").length, r.steps.split(". ").length);
  }
  for (const pt of [true, false]) {
    const t = translator(pt);
    assert.ok(t(recipes[9].steps).includes("200 °C"));
    assert.ok(t(recipes[1].steps).includes("6 h"));
  }
});
