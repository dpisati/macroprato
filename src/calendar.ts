import { mainSlots, snackSlotsByPriority } from "./mealSlots.ts";
import { allRecipes as recipes, nutrients } from "./food.ts";
import {
  calculate,
  sum,
  daySplit,
  day,
  splits,
  portion,
  type Profile,
} from "./plan.ts";
import {
  preferenceScore,
  catalog,
  compatible,
  matching,
  groupFor,
} from "./catalog.ts";
export type Meal = ReturnType<typeof day>[number] & {
  time?: string;
  remind?: boolean;
  eaten?: boolean;
  manual?: boolean;
  extra?: boolean;
};
export type Schedule = {
  fillKey?: string;
  meals: Meal[];
  target: number[];
  tdee: number;
};
export type Calendar = Record<string, Schedule>;
export const dateKey = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
export const offsetDate = (date: Date, n: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + n, 12);
export function moveSlot(plan: Schedule, from: number, to: number): Schedule {
  const meals = [...plan.meals];
  const a = meals.findIndex((m) => m.i === from),
    b = meals.findIndex((m) => m.i === to);
  if (a < 0 || b < 0 || a === b) return plan;
  meals.splice(b, 0, ...meals.splice(a, 1));
  return { ...plan, meals };
}
export function keepOrder(previous: Meal[], next: Meal[]) {
  const ordered = previous.some((m, i) => i > 0 && m.i < previous[i - 1].i);
  if (!ordered) return next.sort((a, b) => a.i - b.i);
  const rank = (m: Meal) => previous.findIndex((item) => item.i === m.i);
  return next.sort(
    (a, b) => (rank(a) < 0 ? previous.length : rank(a)) - (rank(b) < 0 ? previous.length : rank(b)),
  );
}
export function emptyDay(x: Profile, date?: string): Schedule {
  const weekday = date ? (new Date(date + "T12:00:00").getDay() + 6) % 7 : 0;
  const { target, tdee } = calculate(x);
  return {
    target,
    tdee,
    meals: daySplit(x, weekday).flatMap((percent, i) =>
      percent
        ? [
            {
              key: String(i),
              i,
              id: -1,
              percent,
              aim: target.map((v) => (v * percent) / 100),
              ingredients: {},
              total: [0, 0, 0, 0],
            },
          ]
        : [],
    ),
  };
}
export function migrate(
  monday: Date,
  x: Profile,
  swaps: Record<string, number>,
  today: string,
  legacy: boolean,
) {
  const calendar: Calendar = {};
  if (!legacy || calculate(x).error) return calendar;
  for (let i = 0; i < 7; i++) {
    const key = dateKey(offsetDate(monday, i));
    calendar[key] = {
      ...emptyDay(x, key),
      meals: day(x, i, swaps).map((m) => ({
        ...m,
        manual: Object.hasOwn(swaps, m.key),
      })),
    };
  }
  return calendar;
}
// Rebase only open and future dates. Dated history and eaten amounts are snapshots.
export function revise(calendar: Calendar, x: Profile, today: string) {
  const updated = { ...calendar };
  const manualOnly = !!calculate(x).error;
  for (const [key, old] of Object.entries(calendar)) {
    if (key < today) continue;
    const next = emptyDay(x, key);
    next.fillKey = old.fillKey;
    const requested = next.meals.length;
    // Preserve selected and timed slots, replacing unassigned slots first.
    const pinned = old.meals.filter(
      (m) => m.eaten || m.time || (m.manual && compatible(m.id, x.diet)),
    );
    const protectedSlots = new Set(pinned.map((m) => m.i));
    for (const prior of pinned) {
      if (next.meals.some((m) => m.i === prior.i)) continue;
      const replace = next.meals
        .filter((m) => !protectedSlots.has(m.i))
        .sort((a, b) => a.percent - b.percent)[0];
      if (replace) {
        replace.i = prior.i;
        replace.key = String(prior.i);
      } else next.meals.push({ ...prior });
    }
    if (next.meals.length > requested) {
      const shares = splits[next.meals.length]?.filter(Boolean) ?? next.meals.map(m => m.percent);
      next.meals
        .sort((a, b) => a.i - b.i)
        .forEach((m, i) => (m.percent = shares[i]));
    }
    const eaten = pinned.filter((m) => m.eaten);
    const left = next.target.map((v, j) =>
      Math.max(0, v - eaten.reduce((sum, m) => sum + m.aim[j], 0)),
    );
    const remain = next.meals.filter((m) => !eaten.some((e) => e.i === m.i));
    const weight = remain.reduce((s, m) => s + m.percent, 0);
    for (const m of remain) {
      if (left[0] <= 0) continue;
      m.aim = left.map((v) => (v * m.percent) / weight);
      m.percent = Math.round((m.aim[0] * 100) / next.target[0]);
    }

    next.meals = next.meals.map((m) => {
      const prior = old.meals.find((a) => a.i === m.i);
      if (prior?.eaten) return prior;
      if (!prior) return m;
      if (prior.time) m.time = prior.time;
      if (!compatible(prior.id, x.diet))
        return {
          ...m,
          id: -1,
          manual: false,
          remind: false,
          total: [0, 0, 0, 0],
          ingredients: {},
        };
      return {
        ...m,
        id: prior.id,
        manual: prior.manual,
        extra: prior.extra,
        ...(prior.remind ? { remind: true } : {}),
        ...(manualOnly
          ? { ingredients: prior.ingredients, total: prior.total }
          : portion(prior.id, m.aim)),
      };
    });

    keepOrder(old.meals, next.meals);
    updated[key] = next;
  }
  return updated;
}
// Backups and the day picker require at least one scheduled slot.
export function removeVacancy(plan: Schedule, slot: number): Schedule {
  if (plan.meals.length <= 1 || !plan.meals.some(m => m.i === slot && m.id === -1)) return plan;
  return { ...plan, meals: plan.meals.filter(m => m.i !== slot) };
}
export function extraSlot(plan: Schedule) {
  return [...snackSlotsByPriority, ...mainSlots].find((i) => !plan.meals.some((m) => m.i === i));
}

// Keep slot identity, calorie guide, time and reminder attached to the schedule.
// Move the actual servings intact so changing their order never recalculates portions.
export function reorderMeal(
  plan: Schedule,
  source: number,
  destination: number,
): Schedule {
  const from = plan.meals.find((m) => m.i === source);
  const to = plan.meals.find((m) => m.i === destination);
  if (!from || !to || from === to || from.id < 0 || from.eaten || to.eaten)
    return plan;
  return {
    ...plan,
    meals: plan.meals
      .map((slot) => {
        const content = slot === from ? to : slot === to ? from : null;
        if (!content) return slot;
        return {
          ...slot,
          id: content.id,
          ingredients: content.ingredients,
          total: content.total,
          manual: content.manual,
        };
      })
      .filter(
        (slot) =>
          !(slot.i === source && slot.id < 0 && slot.extra && !slot.time),
      ),
  };
}

export function duplicateMeal(plan: Schedule, source: number): Schedule {
  const meal = plan.meals.find((m) => m.i === source && m.id >= 0);
  const i = extraSlot(plan) ?? plan.meals.find((m) => m.id < 0)?.i;
  if (!meal || i === undefined) return plan;
  const existing = plan.meals.find((m) => m.i === i);
  const copy: Meal = {
    ...structuredClone(meal),
    i,
    key: String(i),
    extra: !existing || !!existing.extra,
    manual: true,
    eaten: false,
    time: existing?.time,
    remind: existing?.remind,
    aim: existing?.aim ?? [...meal.total],
    percent: existing?.percent ?? meal.percent,
  };
  return {
    ...plan,
    meals: keepOrder(plan.meals, [
      ...plan.meals.filter((m) => m.i !== i),
      copy,
    ]),
  };
}

export function addExtra(
  plan: Schedule,
  id: number,
  x: Profile,
  adjust: boolean,
): Schedule {
  const i = extraSlot(plan);
  if (i === undefined || !compatible(id, x.diet, x.avoid)) return plan;
  const ingredients = recipes[id].ingredients;
  const base = nutrients(ingredients);
  const current = sum(plan.meals);
  const left = plan.target.map((n, j) => n - current[j]);
  const scale = adjust && left[0] >= 60 ? Math.min(1, left[0] / base[0]) : 1;
  const aim = base.map((n, j) =>
    j === 0 ? n * scale : Math.max(1, Math.min(n * scale, left[j])),
  );
  const fit =
    adjust && left[0] >= 60
      ? portion(id, aim)
      : { ingredients: { ...ingredients }, total: base };
  const extra = {
    ...fit,
    id,
    i,
    key: String(i),
    manual: true,
    extra: true,
    eaten: false,
    aim,
    percent: Math.max(1, Math.round((100 * aim[0]) / plan.target[0])),
  };
  return { ...plan, meals: keepOrder(plan.meals, [...plan.meals, extra]) };
}
export function editMeal(
  plan: Schedule,
  i: number,
  id: number,
  baseServing = false,
): Schedule {
  return {
    ...plan,
    meals: plan.meals
      .filter((m) => !(id < 0 && m.i === i && m.extra))
      .map((m) =>
        m.i !== i
          ? m
          : {
              ...m,
              id,
              manual: id >= 0,
              ...(id < 0 ? { remind: false } : {}),
              eaten: false,
              ...(id < 0
                ? { ingredients: {}, total: [0, 0, 0, 0] }
                : baseServing
                  ? {
                      ingredients: { ...recipes[id].ingredients },
                      total: nutrients(recipes[id].ingredients),
                    }
                  : portion(id, m.aim)),
            },
      ),
  };
}
// Only reconsider automatic suggestions on an explicit fill after settings change.
function fillKey(x: Profile) {
  return JSON.stringify([
    x.diet,
    x.pattern ?? 0,
    [...(x.likes ?? [])].sort(),
    ...(x.preferredFoods?.length ? [[...x.preferredFoods].sort()] : []),
    calculate(x).target,
    ...(x.avoid?.length ? [[...x.avoid].sort()] : []),
  ]);
}
export function staleSuggestions(plan: Schedule, x: Profile) {
  return plan.meals.some(
    (m) =>
      m.id >= 0 &&
      !m.manual &&
      !m.eaten &&
      (!compatible(m.id, x.diet, x.avoid) ||
        (plan.fillKey !== undefined
          ? plan.fillKey !== fillKey(x)
          : !!(
              x.likes?.length ||
              x.preferredFoods?.length ||
              x.pattern ||
              x.macroShares
            ))),
  );
}
export function clearMeals(
  plan: Schedule,
  suggestionsOnly = false,
  slots?: number[],
) {
  let next = plan;
  for (const m of plan.meals)
    if (
      (!slots || slots.includes(m.i)) &&
      m.id >= 0 &&
      !m.eaten &&
      (!suggestionsOnly || !m.manual)
    )
      next = editMeal(next, m.i, -1);
  return next;
}

export type FillMode = "variety" | "favorites";
export function fillPlan(
  plan: Schedule,
  x: Profile,
  favs: number[],
  seed: number,
  mode?: FillMode,
  weekUsage: ReadonlyMap<number, number> = new Map(),
): Schedule {
  const { target, tdee, error } = calculate(x);
  if (error) return plan;
  const refresh = staleSuggestions(plan, x);
  const meals = plan.meals.map((m) =>
    refresh && m.id >= 0 && !m.manual && !m.eaten
      ? { ...m, id: -1, ingredients: {}, total: [0, 0, 0, 0] }
      : m,
  );
  const used = new Set(meals.map((m) => m.id));
  const carbBudget = x.pattern === 2 || x.pattern === 3 || !!x.macroShares;
  const left = target.map(
    (v, k) => v - meals.reduce((s, m) => s + m.total[k], 0),
  );
  let weight = meals.reduce((s, m) => s + (m.id < 0 ? m.percent : 0), 0);
  meals.forEach((m, index) => {
    if (m.id >= 0 || left[0] < 40 || weight <= 0) return;
    const aim = left.map((v, k) =>
      Math.max(k ? 1 : 0, (v * m.percent) / weight),
    );
    const ids = matching(x.diet, groupFor(m.i), [], x.avoid);
    let best = Infinity;
    for (const id of ids) {
      const fit = portion(id, aim);
      // A favourite never bypasses the diet, meal type or explicit carb budget.
      if (carbBudget && fit.total[2] > left[2]) continue;
      const mismatch = fit.total.reduce(
        (s, v, k) =>
          s +
          (Math.abs(v - aim[k]) /
            Math.max(aim[k], target[k] * m.percent * 0.003)) *
            [5, 1, carbBudget ? 2 : 0.5, 0.5][k],
        0,
      );
      const preferred = preferenceScore(id, x);
      // Keep snacks small and convenient. Main meals absorb the remaining targets.
      const quick =
        groupFor(m.i) === 1 &&
        recipes[id].simple &&
        fit.total[0] <= Math.min(300, aim[0] * 1.2);
      const cost =
        (quick ? mismatch * 0.38 - 1.5 : mismatch) -
        0.4 * catalog[id].foodPriority +
        (used.has(id) ? 2 : 0) -
        (preferred ? 2 + 0.35 * (preferred - 1) : 0) -
        (x.pattern === 1 &&
        catalog[id].tags.some((tag) => [2, 12, 13, 22].includes(tag))
          ? 1.25
          : 0) -
        (mode === "variety"
          ? 0
          : favs.includes(id)
            ? mode === "favorites"
              ? 4
              : 1.1
            : 0) +
        (mode === "variety" ? (weekUsage.get(id) ?? 0) * 4 : 0) +
        (0.28 * ((id * 31 + seed * 17 + m.i * 7) % 23)) / 23;
      if (cost < best) {
        best = cost;
        meals[index] = { ...m, ...fit, aim, id, manual: false };
      }
    }
    const choice = meals[index];
    if (choice.id >= 0) {
      used.add(choice.id);

      choice.total.forEach((v, k) => (left[k] -= v));
    }
    weight -= m.percent;
  });
  return { ...plan, meals, target, tdee, fillKey: fillKey(x) };
}

export function copyDay(
  source: Schedule,
  dest: Schedule,
  diet: number,
  keepPortions = false,
  avoid?: string[],
) {
  let count = 0,
    replaced = 0;
  const meals = dest.meals.map((m) => {
    const match = source.meals.find((a) => a.i === m.i);
    if (m.eaten || !match || !compatible(match.id, diet, avoid)) return m;
    count++;
    if (m.id >= 0) replaced++;
    return {
      ...structuredClone(match),
      ...(match.percent !== m.percent
        ? {
            percent: m.percent,
            aim: m.aim,
            ...(!keepPortions ? portion(match.id, m.aim) : {}),
          }
        : {}),
      time: m.time,
      remind: m.remind,
      manual: true,
      eaten: false,
      key: m.key,
    };
  });
  return { plan: { ...dest, meals }, count, replaced };
}
