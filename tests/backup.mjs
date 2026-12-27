import test from "node:test";
import assert from "node:assert/strict";
import { demo } from "../src/plan.ts";
import { emptyDay, editMeal, clearMeals } from "../src/calendar.ts";
import { readBackup, encodeBackup } from "../src/backup.ts";
const plan = editMeal(editMeal(emptyDay(demo), 0, 142), 2, 4);
const saved = {
  profile: demo,
  person: { first: "Demo" },
  calendar: { "2026-12-28": plan },
  favs: [3, 142],
  checks: { test: 3 },
  swaps: {},
  dark: true,
};
test("Local transfer preserves saved meals, preferences and checks", () => {
  const file = readBackup(encodeBackup(saved));
  assert.deepEqual(JSON.parse(file.raw), saved);
  assert.equal(file.days, 1);
  assert.equal(file.favorites, 2);
});
test("Reject incompatible or malformed local copies before replacing", () => {
  for (const value of [
    {},
    { ...saved, person: { photo: "https://example.org" } },
    { ...saved, calendar: { bad: plan } },
    { ...saved, favs: [-1] },
    { ...saved, profile: { ...demo, count: 99 } },
  ])
    assert.throws(() => readBackup(encodeBackup(value)));
  assert.throws(() =>
    readBackup(encodeBackup(saved).replace('"version":1', '"version":2')),
  );
});
test("Clear day respects selected slots, origin and eaten state", () => {
  const day = structuredClone(plan);
  day.meals[0].manual = false;
  assert.deepEqual(
    clearMeals(day, false, [2]).meals.map((m) => m.id),
    [142, -1, -1, -1],
  );
  assert.deepEqual(
    clearMeals(day, true, [0, 2]).meals.map((m) => m.id),
    [-1, 4, -1, -1],
  );
  day.meals[0].eaten = true;
  assert.deepEqual(clearMeals(day, true, [0, 2]), day);
});
