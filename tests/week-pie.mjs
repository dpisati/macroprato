import { test } from "node:test";
import assert from "node:assert/strict";
import { progressPie } from "../src/macroLegend.ts";
test("Weekly pie shades each macro against its own target and preserves overshoot in the legend", () => {
  const goal = [2000, 125, 150, 100];
  const empty = progressPie([0, 0, 0, 0], goal);
  assert.deepEqual(empty.percentages, [0, 0, 0]);
  const pie = progressPie([1850, 62.5, 175, 100], goal);
  assert.deepEqual(pie.percentages, [50, 117, 100]);
  assert.match(pie.gradient, /#f47e53 0% 12.5%, #f47e5352 12.5% 25%/);
  assert.match(pie.gradient, /#9870dc 25% 70%/);
  assert.match(pie.gradient, /#edb731 70% 100%/);
  assert.equal(progressPie(goal, undefined), null);
  assert.equal(progressPie(goal, [2000, 100, 0, 90]), null);
});
