import { maxDaily } from "./mealSlots.ts";
import { validCustomMeals, customRecipeKeys } from "./custom.ts";
import { builtInCount, builtInFoods } from "./food.ts";
import { validAllergies, validAvoid } from "./avoid.ts";
import { diets } from "./catalog.ts";
export const storageKey = "plateplan.v1";
export const encodeBackup = (data: unknown) =>
  JSON.stringify({ format: "MealMate", version: 1, data });
const record = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const num = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v);
const index = (v: unknown, max: number) =>
  num(v) && Number.isInteger(v) && v >= 0 && v < max;
const vector = (v: unknown, n: number) =>
  Array.isArray(v) && v.length === n && v.every(num);
const validFoods = (v: unknown) =>
  v === undefined ||
  (Array.isArray(v) &&
    v.length <= builtInFoods.size &&
    v.every((k) => builtInFoods.has(k)));
const ints = (v: unknown, n: number) =>
  Array.isArray(v) && v.every((x) => index(x, n));
const date = (v: unknown) =>
  typeof v === "string" &&
  /^\d{4}-\d\d-\d\d$/.test(v) &&
  new Date(v).toISOString().slice(0, 10) === v;
const snacks = (v: unknown) =>
  v === undefined ||
  (Array.isArray(v) && v.length === 7 && v.every((i) => index(i, 4)));
const counts = (v: unknown) =>
  v === undefined ||
  (Array.isArray(v) && v.length === 7 && v.every((i) => index(i, maxDaily + 1) && i > 0));
function foodSettings(p: unknown) {
  return (
    record(p) &&
    index(p.diet, diets.length) &&
    index(p.pattern ?? 0, 4) &&
    (p.carbGrams === undefined || num(p.carbGrams)) &&
    (p.carbChoices === undefined ||
      (record(p.carbChoices) && Object.values(p.carbChoices).every(num)))
  );
}
function profile(p: unknown) {
  return (
    record(p) &&
    [
      "height",
      "weight",
      "age",
      "sex",
      "activity",
      "goal",
      "pace",
      "protein",
    ].every((k) => num(p[k])) &&
    index(p.count, maxDaily + 1) &&
    p.count !== 0 &&
    foodSettings(p) &&
    ints(p.likes, 100) &&
    validAvoid(p.avoid) &&
    validFoods(p.preferredFoods) &&
    counts(p.counts) &&
    snacks(p.snackCounts) &&
    (!p.macroShares || vector(p.macroShares, 3)) &&
    [-1, 0, 1].includes(Number(p.risk)) &&
    num(p.risk)
  );
}
function validDay(day: unknown, keys: Map<number, Set<string>>) {
  if (
    !record(day) ||
    !vector(day.target, 4) ||
    !num(day.tdee) ||
    !Array.isArray(day.meals) ||
    !day.meals.length ||
    day.meals.length > maxDaily
  )
    return false;
  const seen = new Set();
  for (const m of day.meals) {
    if (
      !record(m) ||
      !index(m.i, maxDaily) ||
      seen.has(m.i) ||
      !(
        m.id === -1 ||
        index(m.id, builtInCount) ||
        (num(m.id) && keys.has(m.id))
      ) ||
      !vector(m.total, 4) ||
      !vector(m.aim, 4) ||
      !record(m.ingredients) ||
      !Object.entries(m.ingredients).every(
        ([k, g]) =>
          (builtInFoods.has(k) || keys.get(Number(m.id))?.has(k)) &&
          num(g) &&
          g >= 0,
      ) ||
      !["manual", "eaten", "remind", "extra"].every(
        (k) => m[k] === undefined || typeof m[k] === "boolean",
      ) ||
      (m.time !== undefined && typeof m.time !== "string")
    )
      return false;
    seen.add(m.i);
  }
  return true;
}
export function readBackup(text: string) {
  const file = JSON.parse(text, (key, v) => {
    if (
      ["__proto__", "prototype", "constructor"].includes(key) ||
      (typeof v === "number" && !Number.isFinite(v))
    )
      throw Error();
    return v;
  });
  if (file?.format !== "MealMate" || file.version !== 1 || !record(file.data))
    throw Error();
  const d: Record<string, unknown> = file.data;
  const custom = d.custom ?? [];
  if (!validCustomMeals(custom)) throw Error();
  const keys = customRecipeKeys(custom);
  const { calendar, person, preferences, prepSelection: s, draft } = d;
  if (
    !record(calendar) ||
    !Object.entries(calendar).every(([k, v]) => date(k) && validDay(v, keys)) ||
    !Array.isArray(d.favs) ||
    !d.favs.every((id) => index(id, builtInCount) || keys.has(id)) ||
    !record(d.swaps) ||
    !counts(d.counts) ||
    !snacks(d.snackCounts) ||
    (d.food !== undefined && !foodSettings(d.food)) ||
    (d.weekly !== undefined &&
      (!index(d.weekly, maxDaily * 7 + 1) || Number(d.weekly) < 7)) ||
    (d.dark !== undefined &&
      d.dark !== "system" &&
      typeof d.dark !== "boolean") ||
    !["pt", "imperial", "onboarding", "alertsPaused"].every(
      (k) => d[k] === undefined || typeof d[k] === "boolean",
    ) ||
    (d.profile !== null && !profile(d.profile))
  )
    throw Error();
  if (
    person !== undefined &&
    (!record(person) ||
      ["first", "last"].some(
        (k) => person[k] !== undefined && typeof person[k] !== "string",
      ) ||
      (person.photo !== undefined &&
        (typeof person.photo !== "string" ||
          !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(
            person.photo,
          ))))
  )
    throw Error();
  if (
    preferences !== undefined &&
    (!record(preferences) ||
      !ints(preferences.likes, 100) ||
      !validAvoid(preferences.avoid) ||
      !validFoods(preferences.preferredFoods) ||
      !validAllergies(preferences.allergies) ||
      !num(preferences.risk))
  )
    throw Error();
  if (
    draft !== undefined &&
    (!record(draft) ||
      !profile(draft.fields) ||
      !record(draft.raw) ||
      !Object.values(draft.raw).every((v) => typeof v === "string"))
  )
    throw Error();
  if (
    s !== undefined &&
    (!record(s) ||
      !date(s.first) ||
      !ints(s.days, 7) ||
      (s.excluded !== undefined &&
        (!Array.isArray(s.excluded) ||
          !s.excluded.every((v) => typeof v === "string"))) ||
      (s.finished !== undefined && !record(s.finished)))
  )
    throw Error();
  if (
    d.checks !== undefined &&
    (!record(d.checks) || !Object.values(d.checks).every(num))
  )
    throw Error();
  return {
    raw: JSON.stringify(d),
    days: Object.keys(calendar).length,
    favorites: d.favs.length,
    custom: custom.length,
  };
}
