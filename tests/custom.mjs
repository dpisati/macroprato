import test from "node:test";
import assert from "node:assert/strict";
import {
  customRecipeKeys,
  loadCustomMeals,
  validCustomMeals,
  perHundred,
  customTotals,
  firstCustomId,
} from "../src/custom.ts";
import {
  builtInCount,
  recipes,
  allRecipes,
  nutrients,
  foods,
} from "../src/food.ts";
import {
  compatible,
  matching,
  selectable,
  proteinFirst,
} from "../src/catalog.ts";
import { emptyDay, editMeal } from "../src/calendar.ts";
import { demo } from "../src/plan.ts";
import { translator } from "../src/i18n.ts";
import { recipeQuery } from "../src/search.ts";
import { shopping, approximateUnits } from "../src/shopping.ts";
import { readBackup, encodeBackup } from "../src/backup.ts";
const name = "Test · protein bar";
const product = perHundred(
  {
    name,
    code: "3017620422003",
    off: true,
    serving: 50,
    kcal: 205,
    protein: 20,
    fat: 5,
    carbs: 15,
  },
  true,
);
const items = [
  { food: product, grams: 25 },
  { food: "Maçã", grams: 182 },
  { food: "Granola de cacau e framboesa", grams: 30 },
];
const bowl = { title: "Breakfast bowl", items, diet: 0 };
const bar = { title: name, items: [items[0]], diet: 0 };
const id = firstCustomId;
test("Serving and 100 g labels produce the same nutrients, including partial servings and energy from the label", () => {
  assert.deepEqual(perHundred({ ...product }, false), product);
  assert.deepEqual(customTotals([items[0]]), [102.5, 10, 7.5, 2.5]);
  assert.deepEqual(
    customTotals([{ food: { ...product, kcal: undefined }, grams: 25 }]),
    [92.5, 10, 7.5, 2.5],
  );
  for (const serving of [0, NaN, undefined, -1])
    assert.equal(perHundred({ ...product, serving }, true), undefined);
});
test("Invalid recipes cannot overwrite built-in IDs, inject food keys or create infinite numbers", () => {
  for (const food of [
    "__proto__",
    "constructor",
    "@product:10000:3",
    { ...product, protein: NaN },
    { ...product, fat: 100 },
    { ...product, carbs: -1 },
    { ...product, kcal: Infinity },
    { ...product, code: "javascript:" },
  ]) {
    const invalid = [{ ...bar, items: [{ food, grams: 1 }] }];
    assert.equal(validCustomMeals(invalid), false);
    assert.throws(() => loadCustomMeals(invalid));
  }
  assert.equal(validCustomMeals([{ ...bar, items: [] }]), false);
  assert.equal(validCustomMeals([{ ...bar, title: "  " }]), false);
  assert.equal(recipes.length, builtInCount);
});
test("Personal meals are searchable, selectable, scoped to diet and never auto-filled", () => {
  loadCustomMeals([
    bowl,
    bar,
    { ...bar, items: [{ food: "Maçã", grams: 182 }] },
    { ...bar, diet: 2 },
    { ...bar, diet: 2, items: [{ food: "Ovo sem casca", grams: 50 }] },
  ]);
  assert.ok(selectable(0).includes(id));
  assert.ok(!matching(0, -1).includes(id));
  assert.ok(!compatible(id, 2));
  assert.ok(compatible(id + 2, 2));
  assert.ok(compatible(id + 3, 2));
  assert.ok(!compatible(id + 4, 2));
  for (const q of [
    "breakfast",
    "apple",
    "maçã",
    "protein bar",
    "granola",
    "3017620422003",
  ])
    assert.ok(recipeQuery(q)(id), q);
  assert.equal(proteinFirst([id + 1, id], [], 1)[0], id);
  assert.equal(translator(true)(allRecipes[id].title), bowl.title);
  assert.equal(recipes.length, builtInCount);
});
test("Repeat products aggregate in shopping, corrections do not mutate historical data, backups restore without a loaded registry", () => {
  const custom = [
    bowl,
    bar,
    { ...bar, items: [{ food: { ...product, fat: 11 }, grams: 100 }] },
  ];
  loadCustomMeals(custom);
  const date = "2030-01-01";
  let plan = emptyDay(demo, date);
  plan = editMeal(plan, plan.meals[0].i, id);
  plan = editMeal(plan, plan.meals[1].i, id + 1);
  const keys = customRecipeKeys(custom);
  const key = [...keys.get(id + 1)][0];
  assert.ok(keys.get(id).has(key));
  assert.ok(!keys.get(id + 2).has(key));
  const total = plan.meals.reduce((n, m) => n + (m.ingredients[key] ?? 0), 0);
  assert.equal(total, 50);
  assert.equal(shopping({ [key]: total }, [date])[0].buy, 50);
  assert.equal(approximateUnits(key, total, false).count, 1);
  const file = encodeBackup({
    calendar: { [date]: plan },
    profile: null,
    favs: [id],
    swaps: {},
    custom,
  });
  loadCustomMeals([]);
  assert.equal(foods[key], undefined);
  assert.equal(allRecipes[id], undefined);
  const restored = JSON.parse(readBackup(file).raw);
  loadCustomMeals(restored.custom);
  assert.deepEqual(
    nutrients(allRecipes[id + 1].ingredients),
    [102.5, 10, 7.5, 2.5],
  );
  assert.equal(translator(false)(key), name);
  assert.throws(() => readBackup(encodeBackup({ ...restored, custom: [] })));
});
test("A batch retains all ingredients and plans one serving across exports", () => {
  const custom = [{ ...bowl, servings: 4 }, bar];
  for (const servings of [0, -1, 1.5, null, "2", Infinity])
    assert.equal(validCustomMeals([{ ...bowl, servings }]), false);
  loadCustomMeals(custom);
  const plan = editMeal(emptyDay(demo), 0, id);
  const expected = customTotals(items).map((n) => n / 4);
  plan.meals[0].total.forEach((n, i) =>
    assert.ok(Math.abs(n - expected[i]) < 1e-8),
  );
  assert.equal(plan.meals[0].ingredients["Maçã"], 45.5);
  const backup = encodeBackup({
    calendar: { "2030-01-01": plan },
    profile: null,
    favs: [id],
    swaps: {},
    custom,
  });
  const restored = JSON.parse(readBackup(backup).raw);
  assert.equal(restored.custom[0].items[1].grams, 182);
  loadCustomMeals(restored.custom);
  assert.equal(allRecipes[id].ingredients["Maçã"], 45.5);
  assert.deepEqual(
    nutrients(allRecipes[id + 1].ingredients),
    customTotals(bar.items),
  );
  loadCustomMeals([]);
});
