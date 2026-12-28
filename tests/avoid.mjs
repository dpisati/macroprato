import test from "node:test";
import assert from "node:assert/strict";
import { demo, day } from "../src/plan.ts";
import { recipes, builtInFoods } from "../src/food.ts";
import { catalog, compatible, selectable } from "../src/catalog.ts";
import { avoidKeys } from "../src/avoid.ts";
import {
  fillPlan,
  editMeal,
  emptyDay,
  staleSuggestions,
} from "../src/calendar.ts";
import { balance } from "../src/balance.ts";
import { quickSnacks, snackIdeas, snackPlans } from "../src/snacks.ts";
import { encodeBackup, readBackup } from "../src/backup.ts";

const avoid = ["milk", "peanut", "soup", "cilantro", "cumin", "food:Tomate"];
const x = { ...demo, avoid, likes: [19, 23] };
const favorites = [0, 24, 128, 142, 148, 149];
test("Avoid ingredients, dairy derivatives, spices and soup types across both languages", () => {
  for (const id of favorites) assert(!selectable(0, avoid).includes(id));
  assert(compatible(123, 0, ["milk"])); // dairy-free dark chocolate
  assert(!compatible(147, 0, ["food:Tomate"]));
  assert(!compatible(146, 2));
  assert(!compatible(147, 5));
  assert(compatible(148, 2));
  assert(!compatible(149, 1));
  const keys = avoidKeys(
    {
      title: "Dinner",
      ingredients: { "Peanut butter": 10 },
      steps: "Add cumin and coriander.",
    },
    [],
  );
  for (const k of ["peanut", "cumin", "cilantro"]) assert(keys.has(k));
  assert(!keys.has("milk"));
  assert(catalog.every((c) => Number.isInteger(c.primary)));
});
test("Favorites and likes cannot override exclusions during fill, balance or snack selection", () => {
  const check = ({ id }) => assert(id < 0 || compatible(id, 0, avoid));
  for (let i = 0; i < 7; i++) {
    day(x, i, { "0-0": 0 }).forEach(check);
    const plan = fillPlan(emptyDay(x), x, favorites, i, "favorites");
    assert(plan.meals.some((m) => m.id >= 0));
    plan.meals.forEach(check);
    balance(plan, x, plan.target, true, favorites).meals.forEach(check);
  }
  const plan = emptyDay(x);
  quickSnacks(plan, x, plan.target, 3, false).forEach(check);
  snackIdeas(plan, x, plan.target, favorites).forEach(check);
  snackPlans(plan, x, plan.target, favorites, 3, false).forEach(check);
  const none = { ...demo, avoid: [...builtInFoods].map((k) => "food:" + k) };
  assert.equal(day(none, 0).length, 0);
  assert(fillPlan(emptyDay(none), none, [], 0).meals.every((m) => m.id === -1));
});
test("Refill honors exclusions without replacing manual or eaten entries", () => {
  const plan = fillPlan(editMeal(emptyDay(demo), 0, 0), demo, [], 1);
  plan.meals[1].eaten = true;
  assert(staleSuggestions(plan, x));
  const next = fillPlan(plan, x, favorites, 2);
  assert.deepEqual(next.meals.slice(0, 2), plan.meals.slice(0, 2));
  assert(
    next.meals
      .slice(2)
      .every((m) => m.id < 0 || compatible(m.id, x.diet, avoid)),
  );
});
test("Avoid settings survive a backup and reject invalid keys", () => {
  const data = {
    calendar: {},
    swaps: {},
    favs: [],
    profile: x,
    preferences: { risk: 0, likes: [], avoid },
  };
  const backup = readBackup(encodeBackup(data));
  assert.deepEqual(JSON.parse(backup.raw).preferences.avoid, avoid);
  assert.throws(() =>
    readBackup(
      encodeBackup({
        ...data,
        preferences: { ...data.preferences, avoid: ["unknown"] },
      }),
    ),
  );
});

test("Health restrictions remain independent of taste preferences", async () => {
  const { exclusions, validAllergies } = await import("../src/avoid.ts");
  const { preferredFirst } = await import("../src/catalog.ts");
  const allergies = ["peanut", "milk"];
  assert(validAllergies(allergies));
  assert(!validAllergies(["soup"]));
  assert.deepEqual(exclusions({ avoid: ["milk", "soup"], allergies }), [
    "milk",
    "soup",
    "peanut",
  ]);
  assert(!compatible(0, 0, exclusions({ avoid: [], allergies })));
  assert.deepEqual(preferredFirst([151, 150], [], ["Chuchu"]), [150, 151]);
  assert(!compatible(150, 2, ["cilantro"]));
  assert(!compatible(152, 2, ["soy"]));
  assert(!compatible(153, 2, ["nuts"]));
  assert(!compatible(155, 2, ["nuts"]));
  for (let id = 150; id <= 155; id++)
    assert(compatible(id, 2, ["milk", "egg"]));
});
