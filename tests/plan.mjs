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
    { activity: 1.4, protein: 2 },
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
    assert.ok(nutrients(r.ingredients).every((v) => v > 0));
});
