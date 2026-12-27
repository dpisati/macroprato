import test from "node:test";
import assert from "node:assert/strict";
import { calculate, demo } from "../src/plan.ts";
import {
  blankProfile,
  restoreFields,
  adjustmentStatus,
  proteinOptions,
  proteinNotice,
} from "../src/onboarding.ts";
import { fillPlan, emptyDay } from "../src/calendar.ts";
import { compatible, diets } from "../src/catalog.ts";
test("Complete low-activity profiles no longer depend on an incompatible default", () => {
  const x = restoreFields({
    age: 34,
    weight: 65,
    height: 165,
    sex: 0,
    activity: 1.4,
  });
  assert.equal(adjustmentStatus(x, x), "ready");
  const old = { ...x, protein: 1.6 };
  assert.equal(adjustmentStatus(old, old), "ready");
  assert.deepEqual(proteinOptions(old), [0.8, 1, 1.2]);
  assert.match(proteinNotice(old, true), /1,2/);
  assert.equal(adjustmentStatus(null, demo), "missing");
  assert.equal(adjustmentStatus(blankProfile, blankProfile), "missing");
  for (const values of [
    { risk: 1 },
    { risk: -1 },
    { age: 65 },
    { weight: 45 },
    { weight: 130 },
    { pattern: 3, carbGrams: 900 },
    { macroShares: [0, 20, 80] },
  ]) {
    const restricted = { ...x, ...values };
    assert.equal(adjustmentStatus(restricted, restricted), "manual");
    const plan = emptyDay(restricted);
    assert.equal(fillPlan(plan, restricted, [], 0), plan);
  }
});
test("Eligibility matrix across diets, patterns, sex, unit conversions, goals, adjustments, activities, meal counts and protein options", () => {
  let total = 0,
    ready = 0;
  for (let diet = 0; diet < diets.length; diet++)
    for (const pattern of [0, 1, 2, 3])
      for (const sex of [0, 1])
        for (const imperial of [false, true])
          for (const goal of [-1, 0, 1])
            for (const pace of [5, 10, 15])
              for (const activity of [1.4, 1.5, 1.55, 1.75, 1.9])
                for (let count = 1; count <= 6; count++)
                  for (const protein of [0.8, 1, 1.2, 1.4, 1.6, 1.8, 2]) {
                    const weight = sex ? 75 : 65,
                      height = sex ? 175 : 165;
                    const x = {
                      ...demo,
                      weight: imperial
                        ? Number((weight / 0.45359237).toFixed(3)) * 0.45359237
                        : weight,
                      height: imperial
                        ? Number((height / 2.54).toFixed(3)) * 2.54
                        : height,
                      diet,
                      pattern,
                      sex,
                      goal,
                      pace,
                      activity,
                      count,
                      protein,
                      carbGrams: pattern === 2 ? 12 : 180,
                    };
                    const c = calculate(x),
                      s = adjustmentStatus(x, x);
                    assert.equal(s, c.error ? "manual" : "ready");
                    if (s === "ready") {
                      ready++;
                      const [energy, p, carbs, f] = c.target;
                      assert.ok(
                        c.target.every((n) => Number.isFinite(n) && n > 0),
                      );
                      assert.ok(
                        Math.abs(energy - 4 * p - 4 * carbs - 9 * f) < 1e-6,
                      );
                      if (activity < 1.55 && protein > 1.2)
                        assert.ok(c.proteinWarning);
                      assert.equal(emptyDay(x).meals.length, count);
                    }
                    total++;
                  }
  console.log({ total, ready, manual: total - ready });
  assert.equal(total, 181440);
});
test("Fill across all diets, patterns and meal counts", () => {
  for (let diet = 0; diet < diets.length; diet++)
    for (let pattern = 0; pattern < 4; pattern++)
      for (let count = 1; count <= 6; count++) {
        const x = {
          ...demo,
          diet,
          count,
          pattern,
          carbGrams: pattern === 2 ? 12 : 175,
        };
        const plan = fillPlan(emptyDay(x), x, [7, 48], 42);
        assert.equal(plan.meals.length, count);
        assert.ok(plan.meals.every((m) => m.id < 0 || compatible(m.id, diet)));
        if (pattern >= 2)
          assert.ok(
            plan.meals.reduce((s, m) => s + m.total[2], 0) <=
              x.carbGrams + 1e-6,
          );
      }
});
import { healthAnswer } from "../src/onboarding.ts";
test("Older settings cannot silently clear pending health checks", () => {
  assert.equal(healthAnswer(-1, 0), -1);
  assert.equal(healthAnswer(1, 0), 1);
  assert.equal(healthAnswer(0, 1), 1);
  assert.equal(healthAnswer(0, 0), 0);
});
import { starterFields } from "../src/onboarding.ts";
test("Unedited starter values adapt, explicit protein and carbs are never replaced", () => {
  const low = { ...demo, activity: 1.4 };
  assert.equal(starterFields(low, {}).protein, 1.2);
  assert.equal(starterFields(low, { proteinSelected: "yes" }).protein, 1.6);
  assert.equal(
    starterFields({ ...low, pattern: 3, carbGrams: 20 }, {}).carbGrams,
    20,
  );
  assert.ok(starterFields({ ...low, pattern: 3 }, {}).carbGrams > 0);
});

import { dayTarget } from "../src/onboarding.ts";
test("Dashboard and adjustments share the profile target unless a valid historical snapshot exists", () => {
  const current = calculate(demo).target;
  const history = [1900, 100, 240, 60];
  for (const saved of [
    undefined,
    [],
    [0, 0, 0, 0],
    [2000, null, 200, 60],
    history,
  ]) {
    assert.deepEqual(dayTarget(saved, current, false), current);
    assert.deepEqual(
      dayTarget(saved, current, true),
      saved === history ? history : current,
    );
  }
});
import { compatibleProtein } from "../src/onboarding.ts";
test("Light activity offers a verified correction without modifying saved choices", () => {
  const x = { ...demo, activity: 1.5, protein: 1.8 };
  assert.equal(adjustmentStatus(x, x), "ready");
  assert.equal(calculate(x).target[1], x.weight * 1.8);
  assert.match(proteinNotice(x, false), /keep your choice/);
  assert.equal(compatibleProtein(x), 1.2);
  assert.equal(calculate({ ...x, protein: compatibleProtein(x) }).error, "");
  assert.equal(x.protein, 1.8);
  assert.equal(compatibleProtein({ ...x, risk: 1 }), undefined);
  assert.equal(
    compatibleProtein({ ...x, macroShares: [25, 50, 25] }),
    undefined,
  );
});
