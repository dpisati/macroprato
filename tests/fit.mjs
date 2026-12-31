import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, sum } from "../src/plan.ts";
import { balance, distance } from "../src/balance.ts";
import { editMeal, emptyDay, fillPlan } from "../src/calendar.ts";
import { matching, compatible, catalog } from "../src/catalog.ts";
import { recipes, nutrients } from "../src/food.ts";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const x = { ...demo, count: 3 };
test("Toast, potato chicken and ground beef wraps hit demo macros without changing recipes", () => {
  const day = [47, 48, 49].reduce(
    (v, id, i) => editMeal(v, i * 2, id),
    emptyDay(x),
  );
  const n = balance(day, x, day.target, false);
  assert.deepEqual(
    n.meals.map((m) => m.id),
    [47, 48, 49],
  );
  assert.deepEqual(sum(n.meals).map(Math.round), day.target.map(Math.round));
  for (const m of n.meals) assert.deepEqual(m.total, nutrients(m.ingredients));
});
test("Replacement improves day without changing eaten meals or times", () => {
  const day = [0, 0, 0].reduce(
    (v, id, i) => editMeal(v, i * 2, id, true),
    emptyDay(x),
  );
  day.meals[0].eaten = true;
  day.meals[2].time = "19:10";
  const was = structuredClone(day);
  const n = balance(day, x, day.target, true);
  assert.deepEqual(day, was);
  assert.deepEqual(n.meals[0], day.meals[0]);
  assert.equal(n.meals[2].time, "19:10");
  assert.ok(n.meals.some((m) => m.id !== 0));
  assert.ok(
    distance(sum(n.meals), day.target) < distance(sum(day.meals), day.target),
  );
});
test("One or two meals and all diets respect ingredient restrictions", () => {
  for (const diet of [0, 1, 2, 3]) {
    for (const count of [1, 2]) {
      const profile = { ...demo, diet, count };
      const day = fillPlan(emptyDay(profile), profile, [6], 3);
      assert.equal(day.meals.length, count);
      assert.ok(day.meals.every((m) => compatible(m.id, diet)));
    }
    for (const id of matching(diet, -1)) {
      const keys = Object.keys(recipes[id].ingredients).join(" ");
      if (diet) assert.doesNotMatch(keys, /Patinho|Frango/);
      if (diet === 1 || diet === 2)
        assert.doesNotMatch(keys, /Salmão|Tilápia|Camarão|Atum/);
      if (diet === 2)
        assert.doesNotMatch(keys, /Ovo|Clara|Cottage|Whey|Iogurte/);
    }
  }
});
test("Source, credits, macros and photo files for each recipe", () => {
  const photos = JSON.parse(readFileSync("src/photos.json"));
  for (const items of [
    recipes.map((r) => r.slug),
    recipes.map((r) => r.title),
    photos.map((p) => p.source),
    recipes.map((r, i) =>
      createHash("sha256")
        .update(readFileSync("public/meals/" + i + ".webp"))
        .digest("hex"),
    ),
  ])
    assert.equal(new Set(items).size, recipes.length);
  recipes.forEach((r, i) => {
    assert.ok(nutrients(r.ingredients).every(Number.isFinite));
    assert.ok(catalog[i].groups.length);
    assert.ok(photos[i].link && photos[i].credit);
  });
});
import { snackSlots, snackIdeas, addSnack } from "../src/snacks.ts";
test("Snacks improve the daily match without replacing food or changing times", () => {
  for (const diet of [0, 1, 2, 3]) {
    const profile = { ...demo, diet };
    const plan = editMeal(emptyDay(profile), 0, matching(diet, 0)[0]);
    plan.meals.find((m) => m.i === 3).time = "15:25";
    const ideas = snackIdeas(plan, profile, plan.target, []);
    assert.ok(ideas.length);
    assert.equal(snackSlots(plan)[0], 3);
    for (const idea of ideas) {
      assert.ok(compatible(idea.id, diet));
      assert.ok(
        distance(idea.after, plan.target) <
          distance(sum(plan.meals), plan.target),
      );
      assert.ok(idea.after[0] <= plan.target[0] + 0.5);
      const next = addSnack(plan, 3, idea);
      assert.equal(next.meals.find((m) => m.i === 3).time, "15:25");
      assert.deepEqual(next.meals[0], plan.meals[0]);
      assert.equal(addSnack(next, 3, idea), next);
    }
    assert.deepEqual(snackIdeas(plan, profile, sum(plan.meals), []), []);
  }
});
test("Proportional fit keeps recipes, ingredient ratios and eaten meals", () => {
  const plan = [47, 48, 49].reduce(
    (v, id, i) => editMeal(v, i * 2, id, true),
    emptyDay(x),
  );
  plan.meals[0].eaten = true;
  const next = balance(plan, x, plan.target, false, [], true);
  assert.ok(
    distance(sum(next.meals), plan.target) <
      distance(sum(plan.meals), plan.target),
  );
  assert.deepEqual(next.meals[0], plan.meals[0]);
  next.meals.forEach((m, i) => {
    const old = plan.meals[i];
    assert.equal(m.id, old.id);
    assert.ok(
      Array.from({ length: 126 }, (_, j) => j + 50).some((scale) =>
        Object.entries(old.ingredients).every(
          ([k, v]) => Math.abs(m.ingredients[k] - (v * scale) / 100) <= 0.51,
        ),
      ),
    );
  });
});

import { snackPlans } from "../src/snacks.ts";
import { calculate } from "../src/plan.ts";
test("BMI 33.7, adapt existing recipes and rebalance with a new snack", () => {
  const profile = { ...x, weight: 103.2 };
  assert.equal(calculate(profile).error, "");
  const plan = [47, 48, 49].reduce(
    (v, id, i) => editMeal(v, i * 2, id, true),
    emptyDay(profile),
  );
  const target = plan.target;
  const next = balance(plan, profile, target, false);
  assert.ok(
    distance(sum(next.meals), target) < distance(sum(plan.meals), target),
  );
  assert.deepEqual(
    next.meals.map((m) => m.id),
    [47, 48, 49],
  );
  const full = [47, 48, 49].reduce(
    (v, id, i) => editMeal(v, i * 2, id),
    emptyDay(profile),
  );
  full.meals[0].eaten = true;
  const suggestions = snackPlans(full, profile, target, [], 3, true);
  assert.ok(suggestions.length);
  for (const s of suggestions) {
    assert.equal(s.plan.meals.length, 4);
    assert.deepEqual(s.plan.meals[0], full.meals[0]);
    assert.deepEqual(s.after, sum(s.plan.meals));
    assert.ok(distance(s.after, target) < distance(sum(full.meals), target));
  }
});

test("Each available YouTube reference is distinct and a complete ingredient translation", async () => {
  const ids = JSON.parse(readFileSync("src/videos.json"));
  const { translator } = await import("../src/i18n.ts");
  assert.equal(ids.length, recipes.length);
  const linked = ids.filter(Boolean);
  assert.equal(new Set(linked).size, linked.length);
  for (const [i, id] of ids.entries()) {
    if (
      recipes[i].simple ||
      [
        "Sanduíche de salpicão leve",
        "Penne com frango",
        "Tofu assado com brócolis e batata",
      ].includes(recipes[i].title)
    )
      assert.equal(id, null);
    else assert.match(id, /^[A-Za-z0-9_-]{11}$/);
    if (i >= 112) assert.match(recipes[i].slug, /^https:\/\//);
    else if (i >= 77)
      assert.equal(recipes[i].slug, "https://www.youtube.com/watch?v=" + id);
    for (const food of Object.keys(recipes[i].ingredients))
      assert.ok(translator(false)(food));
  }
});

test("NZ dishes retain translations, diet exclusions and adjusted shopping weights", async () => {
  const { recipeQuery } = await import("../src/search.ts");
  const { translator } = await import("../src/i18n.ts");
  const { prep } = await import("../src/prep.ts");
  const { shopping } = await import("../src/shopping.ts");
  const ids = [112, 113, 114, 115, 116, 117];
  const dates = ["2026-12-21", "2026-12-22"];
  for (const [i, query] of [
    "butter chicken",
    "pad thay",
    "mince pie",
    "hoki",
    "sausage roll",
    "toastie",
  ].entries()) {
    const id = ids[i],
      r = recipes[id];
    assert.ok(recipeQuery(query)(id) && recipeQuery("nz")(id));
    for (const text of [r.steps, r.title])
      assert.notEqual(translator(false)(text), text);
    assert.equal(compatible(id, 1), id === 117);
    assert.equal(compatible(id, 2), false);
    assert.equal(compatible(id, 3), [113, 115, 117].includes(id));
    assert.equal(compatible(id, 4), ![114, 116].includes(id));
    assert.equal(compatible(id, 5), ![113, 115].includes(id));
    const day = editMeal(emptyDay(x), 2, id);
    const adjusted = balance(day, x, day.target, false);
    const meal = adjusted.meals.find((m) => m.i === 2);
    assert.equal(meal.id, id);
    assert.deepEqual(meal.total, nutrients(meal.ingredients));
    const report = prep({ [dates[0]]: adjusted }, dates, [], true);
    assert.deepEqual(report.totals, meal.ingredients);
    for (const row of shopping(report.totals, dates)) assert.ok(row.buy > 0);
  }
});
test("Ready-to-eat snacks keep their serving and match search and diet", async () => {
  const { recipeQuery } = await import("../src/search.ts");
  const { portion } = await import("../src/plan.ts");
  const ids = matching(0, 1).filter((id) => recipes[id].simple);
  assert.equal(ids.length, 28);
  for (const q of [
    "apples",
    "banana",
    "nuts",
    "cereal bars",
    "chocolate",
    "maçã",
    "castanhas",
    "barra de cereal",
  ])
    assert.ok(ids.some(recipeQuery(q)), q);
  for (const id of ids) {
    const r = recipes[id];
    assert.deepEqual(portion(id, [900, 40, 80, 15]).ingredients, r.ingredients);
    if (r.title.includes("ao leite")) assert.ok(!compatible(id, 2));
  }
});

import { quickSnacks } from "../src/snacks.ts";
test("Quick snacks include small portions and respect diet, remaining calories and custom carbs", () => {
  const plan = emptyDay(demo);
  const all = quickSnacks(plan, demo, plan.target, 3, false);
  for (const name of [
    "Maçã",
    "Banana",
    "Amêndoas",
    "Iogurte grego natural zero",
    "Barra de proteína vegetal",
    "Barra de cereal com chocolate ao leite",
    "Pipoca sem óleo e sem sal",
  ]) {
    const choice = all.find((a) => recipes[a.id].title === name);
    assert.ok(choice, name);
    assert.deepEqual(choice.total, nutrients(choice.ingredients));
    assert.deepEqual(sum(choice.plan.meals), choice.after);
    assert.ok(choice.total[0] < 180);
  }
  assert.ok(
    quickSnacks(plan, demo, [55, 80, 100, 50], 3, false).some(
      (a) => recipes[a.id].title === "Kiwi",
    ),
  );
  for (const diet of [0, 1, 2, 3, 4, 5]) {
    const options = quickSnacks(
      plan,
      { ...demo, pattern: 2, diet },
      [130, 80, 12, 50],
      3,
      false,
    );
    assert.ok(options.length);
    assert.ok(
      options.every(
        (a) =>
          compatible(a.id, diet) && a.after[0] <= 130.5 && a.after[2] <= 12,
      ),
    );
  }
});
test("Whey shakes keep a single serving and respect dairy restrictions", async () => {
  const { recipeQuery } = await import("../src/search.ts");
  const drinks = matching(0, 1).filter(
    (id) => recipes[id].simple && recipeQuery("whey")(id),
  );
  assert.equal(drinks.length, 4);
  for (const id of drinks) {
    assert.equal(recipes[id].ingredients.Whey, 30);
    assert.equal(compatible(id, 2), false);
    assert.ok(compatible(id, 1));
  }
  assert.equal(drinks.filter(recipeQuery("fruit")).length, 2);
});

test("Every video recipe has distinct English and Portuguese YouTube references", () => {
  const original = JSON.parse(readFileSync("src/videos.json"));
  const library = JSON.parse(readFileSync("src/recipeVideos.json"));
  assert.equal(library.length, original.length);
  const seen = new Set();
  library.forEach((pair, index) => {
    if (!original[index]) return assert.equal(pair, null);
    for (const id of [pair.en, pair.pt]) {
      assert.match(id, /^[A-Za-z0-9_-]{11}$/);
      assert.ok(!seen.has(id), id);
      seen.add(id);
    }
  });
});
