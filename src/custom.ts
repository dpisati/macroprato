import {
  allRecipes,
  builtInFoods,
  foods,
  personalNames,
  type Recipe,
} from "./food.ts";
import {
  allCatalog as catalog,
  classify,
  diets,
  personalCatalog,
} from "./catalog.ts";
import { validCode } from "./barcode.ts";
import { unitWeights } from "./shopping.ts";

export type Product = {
  name: string;
  code?: string;
  off?: boolean;
  protein: number;
  carbs: number;
  fat: number;
  kcal?: number;
  serving?: number;
};
export type Component = { food: string | Product; grams: number };
// Items describe the whole batch. Plans always use a single serving.
export type CustomMeal = {
  servings?: number;
  title: string;
  items: Component[];
  diet: number;
};
export const firstCustomId = 10000;
const named = (s: unknown): s is string =>
  typeof s === "string" &&
  !!s.trim() &&
  s.length <= 100 &&
  !/[\u0000-\u001f]/.test(s);
const amount = (n: number) => Number.isFinite(n) && n >= 0.1 && n <= 10000;
export function validProduct(p: Product) {
  return (
    !!p &&
    named(p.name) &&
    [p.protein, p.carbs, p.fat].every(
      (n) => Number.isFinite(n) && n >= 0 && n <= 100,
    ) &&
    p.protein + p.carbs + p.fat <= 101 &&
    (p.serving === undefined || amount(p.serving)) &&
    (p.kcal === undefined ||
      (Number.isFinite(p.kcal) && p.kcal >= 0 && p.kcal <= 1000)) &&
    (p.code === undefined ||
      (typeof p.code === "string" && validCode(p.code))) &&
    (p.off === undefined ||
      (typeof p.off === "boolean" && (!p.off || !!p.code)))
  );
}
export function validCustomMeals(value: unknown): value is CustomMeal[] {
  return (
    Array.isArray(value) &&
    value.length <= 5000 &&
    value.every(
      (meal: CustomMeal) =>
        meal &&
        named(meal.title) &&
        (meal.servings === undefined ||
          (Number.isSafeInteger(meal.servings) && meal.servings > 0)) &&
        Number.isInteger(meal.diet) &&
        !!diets[meal.diet] &&
        Array.isArray(meal.items) &&
        meal.items.length > 0 &&
        meal.items.length <= 50 &&
        meal.items.every(
          (item) =>
            item &&
            amount(item.grams) &&
            (typeof item.food === "string"
              ? builtInFoods.has(item.food)
              : validProduct(item.food)),
        ),
    )
  );
}
// Identical label snapshots share one shopping line. Corrections cannot change historical nutrition.
function enumerate(
  meals: CustomMeal[],
  visit: (id: number, meal: CustomMeal, keys: string[]) => void,
) {
  const products = new Map<string, string>();
  meals.forEach((meal, i) => {
    const id = firstCustomId + i;
    const keys = meal.items.map(({ food }, j) => {
      if (typeof food === "string") return food;
      const identity = JSON.stringify([
        food.code,
        food.name,
        food.protein,
        food.carbs,
        food.fat,
        food.kcal,
        food.serving,
      ]);
      if (!products.has(identity))
        products.set(identity, "@product:" + id + ":" + j);
      return products.get(identity)!;
    });
    visit(id, meal, keys);
  });
}
export function customRecipeKeys(meals: CustomMeal[]) {
  const map = new Map<number, Set<string>>();
  enumerate(meals, (id, _, keys) => map.set(id, new Set(keys)));
  return map;
}
// A planned portion may differ from the recipe's base serving. Resolve
// saved label snapshots back to products rather than copying internal IDs.
export function copyPortion(meals: CustomMeal[], ingredients: Record<string, number>): Component[] {
  const labels = new Map<string, Product>();
  if (Object.keys(ingredients).some(key => !builtInFoods.has(key))) {
    enumerate(meals, (_, meal, keys) => {
      meal.items.forEach(({ food }, i) => {
        if (typeof food !== "string") labels.set(keys[i], food);
      });
    });
  }
  return Object.entries(ingredients).map(([key, grams]) => {
    const product = labels.get(key);
    return { food: product ? { ...product } : key, grams };
  });
}
export function customTotals(items: Component[]) {
  const totals = [0, 0, 0, 0];
  for (const { food, grams } of items) {
    const [p, c, f, k] =
      typeof food === "string"
        ? foods[food]
        : [food.protein, food.carbs, food.fat, food.kcal];
    [k ?? 4 * p + 4 * c + 9 * f, p, c, f].forEach(
      (value, i) => (totals[i] += (value * grams) / 100),
    );
  }
  return totals;
}
export function personalRecipe(
  id: number,
  meal: CustomMeal,
  keys: string[],
): Recipe {
  const ingredients: Record<string, number> = {};
  const sources = new Set<string>();
  meal.items.forEach(({ food, grams }, j) => {
    const key = keys[j];
    ingredients[key] = (ingredients[key] ?? 0) + grams / (meal.servings ?? 1);
    if (typeof food !== "string" && food.off && food.code)
      sources.add(food.code);
  });
  return {
    title: "@meal:" + id,
    ingredients,
    personal: true,
    simple: true,
    sources: [...sources],
    groups: [0, 1, 2, 3],
    min: 0,
    steps: "",
    slug: "",
  };
}
// Called after local hydration or successful save only. No user records in server rendering.
export function loadCustomMeals(meals: CustomMeal[]) {
  if (!validCustomMeals(meals)) throw Error("Invalid personal recipes");
  for (const id of personalCatalog.keys()) {
    delete allRecipes[id];
    delete catalog[id];
  }
  personalCatalog.clear();
  for (const k of personalNames.keys()) {
    delete foods[k];
    delete unitWeights[k];
  }
  personalNames.clear();
  enumerate(meals, (id, meal, keys) => {
    let labelled = false;
    meal.items.forEach(({ food }, j) => {
      if (typeof food === "string") return;
      labelled = true;
      const key = keys[j];
      personalNames.set(key, food.name);
      foods[key] = [food.protein, food.carbs, food.fat];
      if (food.kcal !== undefined) foods[key].push(food.kcal);
      if (food.serving) unitWeights[key] = food.serving;
    });
    const recipe = personalRecipe(id, meal, keys);
    personalNames.set(recipe.title, meal.title);
    allRecipes[id] = recipe;
    catalog[id] = classify(recipe, id);
    personalCatalog.set(id, labelled ? meal.diet : -1);
  });
}

// All saved products use the same mass basis regardless of the package label.
export function perHundred(label: Product, perServing: boolean) {
  const denominator = perServing ? label.serving : 100;
  if (!denominator || !amount(denominator)) return;
  const convert = (value: number) => (value * 100) / denominator;
  const product = {
    ...label,
    protein: convert(label.protein),
    fat: convert(label.fat),
    carbs: convert(label.carbs),
    kcal: label.kcal === undefined ? undefined : convert(label.kcal),
  };
  if (validProduct(product)) return product;
}
