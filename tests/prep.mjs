import test from "node:test";
import assert from "node:assert/strict";
import { emptyDay, editMeal, dateKey, offsetDate } from "../src/calendar.ts";
import { demo } from "../src/plan.ts";
import { prep, grams } from "../src/prep.ts";
const start = new Date(2026, 11, 29, 12);
const days = Array.from({ length: 7 }, (_, i) => dateKey(offsetDate(start, i)));
const empty = emptyDay(demo);
const calendar = Object.fromEntries(
  days.map((k) => [k, editMeal(editMeal(empty, 2, 6), 4, 6)]),
);
test("Meal Prep: 2–7 dates, exact adjusted component totals and different serving sizes", () => {
  for (let n = 2; n <= 7; n++) {
    const selected = days.slice(0, n);
    const data = prep(calendar, selected, empty.meals);
    assert.equal(data.batches.length, 1);
    assert.equal(data.boxes.length, 2 * n);
    assert.equal(data.gaps.length, 2 * n);
    assert.equal(data.boxes.at(-1).date, selected.at(-1));
    const { boxes, totals } = data.batches[0];
    assert.notEqual(boxes[0].weight, boxes[1].weight);
    assert.equal(
      grams(totals),
      boxes.reduce((s, b) => s + b.weight, 0),
    );
    for (const [name, total] of Object.entries(data.totals)) {
      const expected = selected.reduce(
        (s, key) =>
          s +
          calendar[key].meals.reduce(
            (v, m) => v + (m.ingredients[name] ?? 0),
            0,
          ),
        0,
      );
      assert.equal(total, expected);
      assert.equal(total, totals[name]);
    }
  }
});
test("Meal Prep: gaps, nonconsecutive dates, consumed meals and recalculation", () => {
  const dates = [days[0], days[3]];
  const changed = structuredClone(calendar);
  changed[days[0]].meals[1].eaten = true;
  const a = prep(changed, dates, empty.meals);
  assert.equal(a.eaten, 1);
  assert.equal(a.boxes.length, 3);
  assert.equal(prep(changed, dates, empty.meals, true).boxes.length, 4);
  changed[days[3]] = editMeal(changed[days[3]], 2, -1);
  const b = prep(changed, dates, empty.meals);
  assert.equal(b.boxes.length, 2);
  assert.ok(grams(a.totals) > grams(b.totals));
  assert.throws(() => prep(calendar, days.slice(0, 1), empty.meals));
  assert.throws(() => prep(calendar, [...days, "2027-03-08"], empty.meals));
});
