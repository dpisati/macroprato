import assert from "node:assert/strict";
import test from "node:test";
import { calendarFile, due, timeStamp } from "../src/reminders.ts";
import { emptyDay, editMeal, revise, copyDay } from "../src/calendar.ts";
import { demo } from "../src/plan.ts";
const date = "2027-01-04",
  plan = editMeal(emptyDay(demo), 0, 0);
const meal = plan.meals[0];
meal.time = "09:17";
meal.remind = true;
test("Meal times follow the local date and slot and fire only within their minute", () => {
  const check = (d, p = plan) => due({ [date]: p }, new Date(d)).length;
  assert.equal(check(date + "T09:16:59"), 0);
  assert.equal(check(date + "T09:17:59"), 1);
  assert.equal(check(date + "T09:18:00"), 0);
  assert.equal(check("2027-01-05T09:17:00"), 0);
  assert.ok(Number.isNaN(timeStamp(date, "25:01")));
  const swapped = editMeal(plan, 0, 1);
  assert.equal(swapped.meals[0].time, meal.time);
  assert.equal(check(date + "T09:17:00", swapped), 1);
  const removed = editMeal(plan, 0, -1);
  assert.equal(check(date + "T09:17:00", editMeal(removed, 0, 0)), 0);
  const eaten = structuredClone(plan);
  eaten.meals[0].eaten = true;
  assert.equal(check(date + "T09:17:00", eaten), 0);
  assert.equal(calendarFile(date, eaten.meals[0], true), "");
});
test("Revising targets retains times and repeating a day preserves destination alerts", () => {
  const next = revise({ [date]: plan }, demo, date)[date];
  assert.equal(next.meals[0].time, meal.time);
  assert.equal(next.meals[0].remind, true);
  const dest = emptyDay(demo);
  dest.meals[0].time = "08:00";
  const result = copyDay(plan, dest, 0);
  assert.equal(result.plan.meals[0].time, "08:00");
  assert.ok(!result.plan.meals[0].remind);
});
test("Calendar export has a stable UID, local start and a display alarm", () => {
  for (const pt of [true, false]) {
    const text = calendarFile(date, meal, pt);
    assert.ok(text.includes("UID:2027-01-04-0@mealmate.local"));
    assert.ok(text.includes("DTSTART:20270104T091700"));
    assert.ok(text.includes("TRIGGER:PT0S"));
    assert.ok(text.includes(pt ? "Café da manhã" : "Breakfast"));
    assert.ok(text.split("\r\n").every((l) => Buffer.byteLength(l) <= 75));
  }
});
