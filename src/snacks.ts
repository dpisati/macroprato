import { sum, type Profile, portion } from "./plan.ts";
import { matching, catalog } from "./catalog.ts";
import { allRecipes as recipes, nutrients } from "./food.ts";
import { balance, distance } from "./balance.ts";
import type { Schedule } from "./calendar.ts";

export function snackSlots(plan: Schedule) {
  const ids = [3, 1, 5];
  const occupied = new Set(
    plan.meals.filter((m) => m.id >= 0 || m.eaten).map((m) => m.i),
  );
  const exists = (i: number) => plan.meals.some((m) => m.i === i);
  return ids
    .filter((i) => !occupied.has(i))
    .sort((a, b) => Number(exists(b)) - Number(exists(a)));
}
function withinCarbs(x: Profile, after: number[], target: number[]) {
  return (
    !(x.pattern === 2 || x.pattern === 3 || x.macroShares) ||
    after[2] <= target[2] + 0.01
  );
}
export function snackIdeas(
  plan: Schedule,
  x: Profile,
  target: number[],
  favs: number[],
) {
  const now = sum(plan.meals);
  const remaining = target.map((v, i) => v - now[i]);
  const max = Math.min(350, remaining[0]);
  if (
    !snackSlots(plan).length ||
    max < 60 ||
    target.some((n) => n <= 0 || !Number.isFinite(n))
  )
    return [];
  const initial = distance(now, target);
  return matching(x.diet, 1, [], x.avoid)
    .flatMap((id) => {
      if (plan.meals.some((m) => m.id === id)) return [];
      const base = nutrients(recipes[id].ingredients)[0];
      const limit = Math.min(max, base * 1.25);
      let best = initial,
        idea:
          | {
              id: number;
              total: number[];
              ingredients: Record<string, number>;
              after: number[];
              score: number;
            }
          | undefined;
      for (let k = 0; k < 6; k++) {
        const kcal = limit - (k * (limit - 60)) / 5;
        if (kcal < base * 0.25 || kcal < 60) continue;
        const fit = portion(id, [
          kcal,
          ...remaining
            .slice(1)
            .map((v, i) => Math.max(v, target[i + 1] * 0.04)),
        ]);
        if (fit.total[0] > remaining[0] + 0.5) continue;
        const after = now.map((v, i) => v + fit.total[i]);
        const loss = distance(after, target);
        if (!withinCarbs(x, after, target) || loss >= best) continue;
        best = loss;
        const affinity =
          Number(favs.includes(id)) +
          Number(x.likes?.some((t) => catalog[id].tags.includes(t)));
        idea = {
          ...fit,
          id,
          after,
          score: loss * (1 - affinity * 0.02 - 0.06 * catalog[id].foodPriority),
        };
      }
      return idea ? [idea] : [];
    })
    .sort((a, b) => a.score - b.score)
    .slice(0, 4);
}
export function addSnack(
  plan: Schedule,
  i: number,
  idea: ReturnType<typeof snackIdeas>[number],
): Schedule {
  if (!snackSlots(plan).includes(i)) return plan;
  const existing = plan.meals.find((m) => m.i === i);
  const { id, ingredients, total } = idea;
  const snack = {
    key: String(i),
    percent: Math.max(1, Math.round((total[0] * 100) / plan.target[0])),
    aim: total,
    ...existing,
    i,
    id,
    ingredients,
    total,
    manual: true,
    eaten: false,
  };
  return {
    ...plan,
    meals: [...plan.meals.filter((m) => m.i !== i), snack].sort(
      (a, b) => a.i - b.i,
    ),
  };
}

// Compare complete day totals, keeping consumed portions fixed.
export function snackPlans(
  plan: Schedule,
  x: Profile,
  target: number[],
  favs: number[],
  slot: number,
  adjust: boolean,
) {
  if (!snackSlots(plan).includes(slot)) return [];
  const now = sum(plan.meals);
  if (!adjust)
    return snackIdeas(plan, x, target, favs).map((idea) => ({
      ...idea,
      plan: addSnack(plan, slot, idea),
    }));
  const original = distance(now, target);
  if (
    !plan.meals.some((m) => m.id >= 0 && !m.eaten) ||
    now.every((v, i) => Math.round(v) === Math.round(target[i]))
  )
    return [];
  const available = target[0] - sum(plan.meals.filter((m) => m.eaten))[0];
  if (available < 100) return [];
  return matching(x.diet, 1, [], x.avoid)
    .flatMap((id) => {
      if (plan.meals.some((m) => m.id === id)) return [];
      const kcal = Math.min(
        275,
        available * 0.15,
        nutrients(recipes[id].ingredients)[0],
      );
      if (kcal < 60) return [];
      const portionData = portion(
        id,
        target.map((v) => (v * kcal) / target[0]),
      );
      const proposal = addSnack(plan, slot, {
        ...portionData,
        id,
        after: now,
        score: 0,
      });
      const adjusted = balance(proposal, x, target, false);
      const snack = adjusted.meals.find((m) => m.i === slot)!;
      const after = sum(adjusted.meals);
      const loss = distance(after, target);
      if (
        !withinCarbs(x, after, target) ||
        loss >= original ||
        snack.total[0] < 60 ||
        snack.total[0] > 350 ||
        after[0] > target[0] + 0.5
      )
        return [];
      const affinity =
        Number(favs.includes(id)) +
        Number(x.likes?.some((t) => catalog[id].tags.includes(t)));
      return [
        {
          id,
          total: snack.total,
          ingredients: snack.ingredients,
          score: loss * (1 - 0.02 * affinity - 0.06 * catalog[id].foodPriority),
          after,
          plan: adjusted,
        },
      ];
    })
    .sort((a, b) => a.score - b.score)
    .slice(0, 4);
}

// Keep the advertised snack portion fixed. Optional rebalancing uses only
// the calories and macros left for the existing meals.
export function quickSnacks(
  plan: Schedule,
  x: Profile,
  target: number[],
  slot: number,
  adjust: boolean,
) {
  if (
    !snackSlots(plan).includes(slot) ||
    target.length !== 4 ||
    target.some((v) => !Number.isFinite(v) || v <= 0)
  )
    return [];
  const now = sum(plan.meals);
  return matching(x.diet, 1, [], x.avoid)
    .flatMap((id) => {
      const recipe = recipes[id];
      if (
        !recipe.simple ||
        recipe.groups ||
        plan.meals.some((m) => m.id === id)
      )
        return [];
      const ingredients = { ...recipe.ingredients };
      if (recipe.title === "Amêndoas" || recipe.title === "Amendoim torrado")
        ingredients[recipe.title] = 15;
      const total = nutrients(ingredients);
      const left = target.map((v, i) => v - total[i]);
      const base =
        adjust && now[0] > left[0] && left.every((v) => v > 0)
          ? balance(plan, x, left, false)
          : plan;
      const after = sum(base.meals).map((v, i) => v + total[i]);
      if (after[0] > target[0] + 0.5 || !withinCarbs(x, after, target))
        return [];
      const idea = {
        id,
        ingredients,
        total,
        after,
        score: distance(after, target),
      };
      return [{ ...idea, plan: addSnack(base, slot, idea) }];
    })
    .sort(
      (a, b) =>
        catalog[b.id].foodPriority - catalog[a.id].foodPriority ||
        a.total[0] - b.total[0],
    );
}
