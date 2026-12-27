import { test } from "node:test";
import assert from "node:assert/strict";
import { calculate, day, sum, demo } from "../src/plan.ts";
import { nutrients, recipes } from "../src/food.ts";
test("Mifflin, atividade, manutenção e ajuste", () => {
  const m = calculate(demo);
  assert.equal(m.rest, 1699);
  assert.equal(m.tdee, 2633);
  assert.equal(m.target[0], 2370);
  assert.equal(calculate({ ...demo, sex: 0 }).rest, 1533);
  assert.equal(calculate({ ...demo, goal: 0 }).target[0], 2633);
  assert.equal(calculate({ ...demo, goal: 1 }).target[0], 2896);
});
test("triagem e limites", () => {
  for (const change of [
    { age: 17 },
    { age: 65 },
    { risk: 1 },
    { risk: -1 },
    { weight: 40 },
    { weight: 120 },
    { weight: 60 },
    { weight: 83, goal: 1 },
  ])
    assert.ok(calculate({ ...demo, ...change }).error);
  assert.equal(calculate({ ...demo, activity: 1.4, protein: 1.2 }).error, "");
});
test("porções, macros e energia nos 28 planos", () => {
  for (const count of [3, 4, 5, 6])
    for (let i = 0; i < 7; i++) {
      const list = day({ ...demo, count }, i);
      assert.equal(list.length, count);
      assert.equal(
        list.reduce((a, b) => a + b.percent, 0),
        100,
      );
      for (const m of list) assert.deepEqual(nutrients(m.ingredients), m.total);
      const [k, p, c, f] = sum(list);
      assert.ok(Math.abs(k - 2370) < 40);
      assert.ok(Math.abs(k - 4 * p - 4 * c - 9 * f) < 1e-6);
    }
});
test("trocas e repetição", () => {
  const x = { ...demo, repeat: true };
  assert.deepEqual(day(x, 0), day(x, 6));
  assert.notDeepEqual(day(demo, 0), day(demo, 1));
  assert.equal(day(x, 5, { "0-0": 11 })[0].id, 11);
  for (const r of recipes)
    assert.ok(
      nutrients(r.ingredients).every(
        (v, i) =>
          Number.isFinite(v) &&
          (v > 0 ||
            (i === 3 && r.title === "Iogurte grego natural zero" && v === 0)),
      ),
    );
});

import { measure } from "../src/measure.ts";
test("Display measures cover the catalog and preserve weights", () => {
  for (const recipe of recipes) {
    const before = nutrients(recipe.ingredients);
    for (const [key, g] of Object.entries(recipe.ingredients)) {
      for (const pt of [true, false])
        assert.match(measure(key, g, pt), /^(?:≈ .* · )?\d+[.,]?\d* (g|mL)/);
    }
    assert.deepEqual(nutrients(recipe.ingredients), before);
  }
  assert.equal(measure("Bebida de soja", 204, true), "200 mL");
  assert.equal(measure("Azeite", 91, false), "100 mL");
  assert.equal(measure("Pão integral", 56, true), "≈ 2 fatias · 56 g");
});
test("Profile macro split preserves energy and existing restrictions", () => {
  const { target } = calculate(demo);
  assert.deepEqual(calculate({ ...demo, pattern: 1 }).target, target);
  for (const pattern of [2, 3]) {
    const x = { ...demo, pattern, carbGrams: 70 };
    const [k, p, c, f] = calculate(x).target;
    assert.equal(c, 70);
    assert.equal(k, 4 * (p + c) + 9 * f);
    assert.equal(calculate({ ...x, carbGrams: 800 }).reason, "carbs");
    assert.equal(calculate({ ...x, risk: 1 }).reason, "profile");
  }
});

test("Plan guidance reflects the selected day and available actions", async () => {
  const { planHint } = await import("../src/planHint.ts");
  const { emptyDay, editMeal } = await import("../src/calendar.ts");
  const plan = emptyDay({ ...demo, count: 3 });
  assert.match(planHint(plan, true, true, false, false), /primeira/);
  const one = editMeal(plan, 0, 0);
  assert.match(planHint(one, false, true, true, false), /Mark only/);
  assert.match(planHint(one, false, true, true, true), /future/);
  assert.match(planHint(one, true, false, false, false), /perfil/);
  const full = editMeal(editMeal(one, 2, 7), 4, 10);
  const hint = (k) =>
    planHint({ ...full, target: [k, 120, 300, 65] }, false, true, false, false);
  assert.match(hint(3000), /Add snack/);
  assert.match(hint(1900), /smaller/);
});

test("Guidance uses the largest relative gap and avoids adding meals above target", async () => {
  const { planHint } = await import("../src/planHint.ts");
  const { emptyDay, editMeal } = await import("../src/calendar.ts");
  const day = editMeal(emptyDay(demo), 0, 0);
  const meal = day.meals[0];
  const example = { ...day, target: [2000, 110, 220, 65] };
  meal.total = [1600, 55, 155, 64];
  assert.match(
    planHint(example, true, true, false, false),
    /400 kcal.*proteína.*tofu/,
  );
  meal.total = [2150, 55, 230, 70];
  assert.match(
    planHint(example, false, true, false, false),
    /150 kcal.*Suggest swaps.*protein/,
  );
});

test("Eating patterns start with separate editable values and retain previous choices", async () => {
  const { changePattern, calculate } = await import("../src/plan.ts");
  const keto = changePattern(demo, 2);
  assert.equal(keto.carbGrams, 40);
  const custom = changePattern({ ...keto, carbGrams: 32 }, 3);
  assert.equal(custom.carbGrams, Math.round(calculate(demo).target[2]));
  const back = changePattern({ ...custom, carbGrams: 215 }, 2);
  assert.equal(back.carbGrams, 32);
  assert.equal(changePattern(changePattern(back, 0), 3).carbGrams, 215);
  assert.equal(changePattern({ ...demo, weight: 0 }, 3).carbGrams, undefined);
});
