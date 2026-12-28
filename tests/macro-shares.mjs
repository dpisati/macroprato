import test from "node:test";
import assert from "node:assert/strict";
import {
  calculate,
  demo,
  macroRange,
  rebalance,
  validShares,
} from "../src/plan.ts";
import { emptyDay, revise } from "../src/calendar.ts";
test("Editing percentages balances one companion and preserves the original", () => {
  const start = [20, 55, 25];
  assert.deepEqual(rebalance(start, 0, 22), [22, 55, 23]);
  assert.deepEqual(rebalance(start, 1, 50), [20, 50, 30]);
  assert.deepEqual(rebalance(start, 2, 30), [20, 50, 30]);
  for (const invalid of [0, -1, NaN, Infinity, 100, 45])
    assert.equal(rebalance(start, 0, invalid), start);
  assert.deepEqual(start, [20, 55, 25]);
});
test("All patterns use the selected shares and preserve energy, resetting restores grams", () => {
  for (const pattern of [0, 1, 2, 3]) {
    const profile = { ...demo, pattern, carbGrams: 12 };
    const x = { ...profile, macroShares: [22, 50, 28] };
    const {
      target: [k, p, c, f],
      error,
    } = calculate(x);
    assert.equal(error, "");
    assert.equal(k, calculate(profile).target[0]);
    assert.equal(p, (k * 22) / 400);
    assert.equal(c, k / 8);
    assert.ok(Math.abs(9 * f - k * 0.28) < 1e-6);
    assert.deepEqual(
      calculate({ ...x, macroShares: undefined }),
      calculate(profile),
    );
    const date = "2026-12-27";
    const updated = revise({ [date]: emptyDay(profile, date) }, x, date);
    assert.deepEqual(updated[date].target, [k, p, c, f]);
  }
});
test("Protein is advisory for edited percentages, profile restrictions remain", () => {
  const x = { ...demo, macroShares: [31, 40, 29] };
  assert.equal(calculate(x).error, "");
  assert.ok(calculate(x).proteinWarning);
  assert.equal(calculate({ ...x, risk: 1 }).reason, "profile");
  assert.equal(
    calculate({ ...x, activity: 1.4, macroShares: [20, 50, 30] })
      .proteinWarning,
    true,
  );
  for (const macroShares of [
    [20, 30, 10],
    [0, 50, 50],
    [10, 90],
    [1.2, 50, 48.7],
  ]) {
    assert.equal(validShares(macroShares), false);
    assert.ok(calculate({ ...demo, macroShares }).error);
  }
});
test("Fractional gram targets survive a round trip and preserve the third macro", () => {
  const start = [20, 55, 25];
  for (const [index, grams] of [
    [0, 133.7],
    [1, 210.3],
    [2, 67.8],
  ]) {
    const kcal = calculate(demo).target[0];
    const { unitsPerPercent, other } = macroRange(start, index, kcal, true);
    const macroShares = JSON.parse(
      JSON.stringify(rebalance(start, index, grams / unitsPerPercent)),
    );
    assert.ok(validShares(macroShares));
    assert.equal(macroShares[3 - index - other], start[3 - index - other]);
    const { target } = calculate({ ...demo, macroShares });
    assert.ok(Math.abs(target[index + 1] - grams) < 1e-8);
    assert.equal(target[0], kcal);
  }
});
