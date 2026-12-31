import { mainSlots, maxMeals, maxSnacks, maxDaily, snackSlotsByPriority } from "./mealSlots.ts";
import { matching, groupFor, compatible } from "./catalog.ts";
import { allRecipes as recipes, nutrients, foods } from "./food.ts";
export const demo = {
  likes: [] as number[],
  diet: 0,
  weight: 75,
  height: 175,
  age: 30,
  sex: 1,
  activity: 1.55,
  goal: -1,
  pace: 10,
  count: 4,
  repeat: false,
  risk: 0,
  protein: 1.6,
};
export type Profile = typeof demo & {
  avoid?: string[];
  preferredFoods?: string[];
  pattern?: number;
  macroShares?: number[];
  carbGrams?: number;
  carbChoices?: Record<number, number>;
  weekly?: number;
  counts?: number[];
  snackCounts?: number[];
};
export const weekCounts = (weekly: number) =>
  Array.from(
    { length: 7 },
    (_, i) => Math.floor(weekly / 7) + Number(i < weekly % 7),
  );
export const dayCount = (x: Profile, i: number) =>
  x.counts?.length === 7 &&
  x.counts.every((n) => Number.isInteger(n) && n >= 1 && n <= maxDaily)
    ? x.counts[i]
    : x.weekly && Number.isInteger(x.weekly) && x.weekly >= 7 && x.weekly <= 7 * maxDaily
      ? weekCounts(x.weekly)[i]
      : x.count;

// Older profiles stored a combined count. Their first three slots were meals.
export function dailyCounts(x: Profile, i: number) {
  const total = dayCount(x, i);
  const n = x.snackCounts?.[i];
  const snacks =
    n !== undefined &&
    Number.isInteger(n) &&
    n >= 0 &&
    n <= maxSnacks &&
    total - n >= 1 &&
    total - n <= maxMeals
      ? n
      : Math.min(maxSnacks, Math.max(0, total - 3));
  return { mains: total - snacks, snacks };
}
export function distribution(mains: number[], snackCounts: number[]) {
  const counts = mains.map((v, i) => v + snackCounts[i]);
  const weekly = counts.reduce((a, b) => a + b, 0);
  return { counts, weekly, count: Math.floor(weekly / 7), snackCounts };
}
export function daySplit(x: Profile, i: number) {
  const { mains, snacks } = dailyCounts(x, i);
  if (mains > 3) {
    // Distribute the remaining budget across mains without reusing snack IDs.
    const shares = Array(maxDaily).fill(0);
    const budget = 100 - 10 * snacks;
    mainSlots.slice(0, mains).forEach((slot, index) => {
      shares[slot] = Math.floor(budget / mains) + Number(index < budget % mains);
    });
    for (const slot of snackSlotsByPriority.slice(0, snacks)) shares[slot] = 10;
    return shares;
  }
  if (!x.snackCounts || !snacks) return splits[mains + snacks];
  const shares = splits[mains].map((n) => (n * (100 - 10 * snacks)) / 100);
  for (const slot of snackSlotsByPriority.slice(0, snacks)) shares[slot] = 10;
  return shares;
}

export const labels = [
  "Café da manhã",
  "Lanche da manhã",
  "Almoço",
  "Lanche da tarde",
  "Jantar",
  "Ceia",
  "Refeição 4",
  "Refeição 5",
  "Refeição 6",
];
export const splits: Record<number, number[]> = {
  1: [0, 0, 100, 0, 0, 0],
  2: [0, 0, 50, 0, 50, 0],
  3: [30, 0, 35, 0, 35, 0],
  4: [25, 0, 35, 15, 25, 0],
  5: [20, 10, 30, 15, 25, 0],
  6: [20, 10, 30, 10, 20, 10],
};
export function validShares(values?: number[]) {
  return (
    Array.isArray(values) &&
    values.length === 3 &&
    values.every((n) => Number.isFinite(n) && n > 0) &&
    Math.abs(values.reduce((a, b) => a + b, 0) - 100) < 1e-9
  );
}
// Keep the unrounded split so a gram edit survives saving and reloading.
export function macroRange(
  shares: number[],
  index: number,
  energy: number,
  grams: boolean,
) {
  const other = index === 2 ? 1 : 2;
  const unitsPerPercent = grams ? energy / (index === 2 ? 900 : 400) : 1;
  const min = Math.ceil(unitsPerPercent * 10 - 1e-9) / 10;
  const max =
    Math.floor(
      (shares[index] + shares[other] - 1) * unitsPerPercent * 10 + 1e-9,
    ) / 10;
  return { min, max, unitsPerPercent, other };
}
// Protein and carb edits use fat as the balance. Fat edits keep protein fixed.
export function rebalance(values: number[], index: number, percent: number) {
  const next = [...values];
  const other = index === 2 ? 1 : 2;
  next[other] += next[index] - percent;
  next[index] = percent;
  return [0, 1, 2].includes(index) && validShares(next) ? next : values;
}
export function calculate(x: Profile) {
  const { age, weight, height, sex, goal, activity, pace, protein } = x;
  const bmi = weight / (height / 100) ** 2;
  const rest = Math.round(
    10 * weight + 6.25 * height - 5 * age + (sex ? 5 : -161),
  );
  const tdee = Math.round(rest * activity);
  const kcal = Math.round(tdee * (1 + (goal * pace) / 100));
  const split = validShares(x.macroShares) ? x.macroShares : undefined;
  const p = split ? (kcal * split[0]) / 400 : weight * protein,
    manual = !split && (x.pattern === 2 || x.pattern === 3),
    carbs = x.carbGrams ?? 0,
    invalid =
      manual &&
      (!Number.isFinite(carbs) || carbs <= 0 || 4 * (p + carbs) >= kcal),
    c = split
      ? (kcal * split[1]) / 400
      : manual && !invalid
        ? carbs
        : (kcal * 0.75 - 4 * p) / 4,
    f = (kcal - 4 * (p + c)) / 9;
  let error = "",
    reason = "";
  if (
    x.risk !== 0 ||
    age < 20 ||
    age > 64 ||
    bmi < 18.5 ||
    bmi >= 35 ||
    height < 130 ||
    height > 225 ||
    weight < 35 ||
    weight > 200 ||
    !Number.isFinite(bmi)
  ) {
    reason = "profile";
    error =
      "Perfil fora do escopo deste planejador para adultos saudáveis de 20 a 64 anos e IMC de 18,5 a menos de 35. Consulte nutricionista para metas individuais.";
  } else if ((goal < 0 && bmi < 20) || (goal > 0 && bmi >= 25)) {
    reason = "goal";
    error =
      "Este objetivo exige orientação individual para o seu IMC. Escolha manter ou consulte nutricionista.";
  } else if (
    kcal < Math.max(rest, sex ? 1500 : 1200) ||
    kcal > 4000 ||
    Math.abs(kcal - tdee) > 500
  ) {
    reason = "energy";
    error =
      "Meta fora dos limites do app. Reduza o ritmo ou procure orientação profissional.";
  }
  const outsideReference =
    ((split ? p / weight : protein) > 1.2 && activity < 1.55) ||
    (split ? split[0] > 30 : (p * 4) / kcal > 0.3) ||
    (split ? split[0] < 10 : (p * 4) / kcal < 0.1);
  if (!error && x.macroShares !== undefined && !split) {
    reason = "split";
    error = "Revise os percentuais. O total deve ser 100%.";
  }
  if (
    !error &&
    (invalid || ![kcal, p, c, f].every((n) => Number.isFinite(n) && n > 0))
  ) {
    reason = "carbs";
    error = "Revise os carboidratos para deixar espaço para gordura.";
  }
  return {
    rest,
    tdee,
    target: [kcal, p, c, f],
    reason,
    error,
    proteinWarning: !error && outsideReference,
  };
}
export function changePattern(x: Profile, pattern: number): Profile {
  const carbChoices = { ...x.carbChoices };
  if ((x.pattern === 2 || x.pattern === 3) && x.carbGrams && x.carbGrams > 0)
    carbChoices[x.pattern] = x.carbGrams;
  const standard = calculate({ ...x, pattern: 0 });
  const initial =
    pattern === 2
      ? 40
      : standard.reason
        ? undefined
        : Math.round(standard.target[2]);
  return {
    ...x,
    pattern,
    carbChoices,
    carbGrams:
      pattern === 2 || pattern === 3
        ? (carbChoices[pattern] ?? initial)
        : undefined,
  };
}
export function day(x: Profile, d: number, swaps: Record<string, number> = {}) {
  const { target } = calculate(x);
  const n = x.repeat ? 0 : d;
  return daySplit(x, d % 7).flatMap((percent, i) => {
    if (!percent) return [];
    const ids = matching(x.diet, groupFor(i), [], x.avoid);
    if (!ids.length) return [];
    const key = n + "-" + i;
    const offset = [0, 1, 0, 3, Math.ceil(ids.length / 2), 4][i] ?? i - 5;
    const id = compatible(swaps[key], x.diet, x.avoid)
      ? swaps[key]
      : ids[(n + offset) % ids.length];
    const aim = target.map((v) => (v * percent) / 100);
    const { ingredients, total } = portion(id, aim);
    return [{ i, key, id, ingredients, total, aim, percent }];
  });
}
export const sum = (meals: ReturnType<typeof day>) =>
  [0, 1, 2, 3].map((i) => meals.reduce((v, m) => v + m.total[i], 0));

export function portion(id: number, aim: number[]) {
  const base = recipes[id].ingredients;
  if (recipes[id].simple)
    return { ingredients: { ...base }, total: nutrients(base) };

  let best = Infinity,
    ingredients: Record<string, number> = {},
    total: number[] = [];
  const lean = Object.keys(base).sort(
    (a, b) => foods[b][0] * base[b] - foods[a][0] * base[a],
  )[0];
  const fat = Object.keys(base).find((k) =>
    ["Azeite", "Pasta de amendoim", "Abacate"].includes(k),
  );
  for (let j = -6; j <= 6; j++)
    for (let h = fat ? -3 : 0; h <= (fat ? 3 : 0); h++) {
      const amounts = Object.fromEntries(
        Object.entries(base).map(([k, v]) => [
          k,
          v *
            (k === lean && k !== "Ovo sem casca"
              ? 1 + j * 0.08
              : k === fat
                ? 1 + h * 0.16
                : 1),
        ]),
      );
      const ratio = aim[0] / nutrients(amounts)[0];
      // Recalculate using the same whole grams shown in the recipe.
      const candidate = Object.fromEntries(
        Object.entries(amounts).map(([k, v]) => [
          k,
          Math.max(1, Math.round(v * ratio)),
        ]),
      );
      const actual = nutrients(candidate);
      const loss =
        actual.reduce(
          (sum, v, k) => sum + [20, 2, 1, 1][k] * ((v - aim[k]) / aim[k]) ** 2,
          0,
        ) +
        j * j * 0.00012 +
        h * h * 0.0002;
      if (loss < best) {
        best = loss;
        ingredients = candidate;
        total = actual;
      }
    }

  return { ingredients, total };
}
