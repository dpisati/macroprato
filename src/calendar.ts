import { calculate, day, splits, portion, type Profile } from "./plan.ts";
import { catalog, compatible, matching, groupFor } from "./catalog.ts";
export type Meal = ReturnType<typeof day>[number] & {
  time?: string;
  remind?: boolean;
  eaten?: boolean;
  manual?: boolean;
};
export type Schedule = { meals: Meal[]; target: number[]; tdee: number };
export type Calendar = Record<string, Schedule>;
export const dateKey = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
export const offsetDate = (date: Date, n: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + n, 12);
export function emptyDay(x: Profile): Schedule {
  const { target, tdee } = calculate(x);
  return {
    target,
    tdee,
    meals: splits[x.count].flatMap((percent, i) =>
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
  if (calculate(x).error) return calendar;
  for (let i = 0; i < 7; i++) {
    const key = dateKey(offsetDate(monday, i));
    if (key < today && !legacy) continue;
    calendar[key] = {
      ...emptyDay(x),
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
  if (calculate(x).error) return updated;
  for (const [key, old] of Object.entries(calendar)) {
    if (key < today) continue;
    const next = emptyDay(x);
    next.meals = next.meals.map((m) => {
      const prior = old.meals.find((a) => a.i === m.i);
      if (prior?.eaten) return prior;
      if (!prior) return m;
      if (prior.time) m.time = prior.time;
      if (!compatible(prior.id, x.diet)) return m;
      return {
        ...m,
        id: prior.id,
        manual: prior.manual,
        ...(prior.remind ? { remind: true } : {}),
        ...portion(prior.id, m.aim),
      };
    });
    for (const prior of old.meals)
      if (prior.eaten && !next.meals.some((m) => m.i === prior.i))
        next.meals.push(prior);
    next.meals.sort((a, b) => a.i - b.i);
    updated[key] = next;
  }
  return updated;
}
export function editMeal(plan: Schedule, i: number, id: number): Schedule {
  return {
    ...plan,
    meals: plan.meals.map((m) =>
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
              : portion(id, m.aim)),
          },
    ),
  };
}
export function fillPlan(
  plan: Schedule,
  x: Profile,
  favs: number[],
  seed: number,
): Schedule {
  if (calculate(x).error) return plan;
  const meals = [...plan.meals],
    used = new Set(meals.map((m) => m.id));
  const left = plan.target.map(
    (v, k) => v - meals.reduce((s, m) => s + m.total[k], 0),
  );
  let weight = meals.reduce((s, m) => s + (m.id < 0 ? m.percent : 0), 0);
  meals.forEach((m, index) => {
    if (m.id >= 0 || left[0] < 40) return;
    const aim = left.map((v, k) =>
      Math.max(k ? 1 : 0, (v * m.percent) / weight),
    );
    const ids = matching(x.diet, groupFor(m.i));
    let best = Infinity;
    for (const id of ids) {
      const fit = portion(id, aim);
      const mismatch = fit.total.reduce(
        (s, v, k) =>
          s +
          (Math.abs(v - aim[k]) / Math.max(aim[k], m.aim[k] * 0.3)) *
            [4, 1, 0.5, 0.5][k],
        0,
      );
      const preferred = x.likes?.some((tag) => catalog[id].tags.includes(tag));
      const cost =
        mismatch +
        (used.has(id) ? 1 : 0) -
        (preferred ? 0.6 : 0) -
        (favs.includes(id) ? 0.45 : 0) +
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
  return { ...plan, meals };
}

export function copyDay(source: Schedule, dest: Schedule, diet: number) {
  let count = 0,
    replaced = 0;
  const meals = dest.meals.map((m) => {
    const match = source.meals.find((a) => a.i === m.i);
    if (m.eaten || !match || !compatible(match.id, diet)) return m;
    count++;
    if (m.id >= 0) replaced++;
    return {
      ...structuredClone(match),
      time: m.time,
      remind: m.remind,
      manual: true,
      eaten: false,
      key: m.key,
    };
  });
  return { plan: { ...dest, meals }, count, replaced };
}
