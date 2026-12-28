import { allRecipes as recipes, nutrients } from "./food.ts";
import { matching, groupFor, compatible, catalog } from "./catalog.ts";
import { sum, portion, type Profile } from "./plan.ts";
import type { Schedule } from "./calendar.ts";

export const distance = (a: number[], goal: number[]) =>
  a.reduce((s, v, i) => s + (i ? 1 : 2) * ((v - goal[i]) / goal[i]) ** 2, 0);
export function balance(
  plan: Schedule,
  x: Profile,
  target: number[],
  swap: boolean,
  favs: number[] = [],
  proportional = false,
) {
  if (target.length !== 4 || target.some((v) => !Number.isFinite(v) || v <= 0))
    return plan;
  const meals = plan.meals.map((m) => ({
    ...m,
    ingredients: { ...m.ingredients },
  }));
  const active = meals.filter(
    (m) => !m.eaten && compatible(m.id, x.diet, x.avoid),
  );
  if (!active.length) return plan;
  const fixed = sum(meals.filter((m) => !active.includes(m)));
  const remaining = target.map((v, i) => v - fixed[i]);
  if (remaining[0] <= 0) return plan;
  let totals = sum(meals);
  // Do not enlarge one recipe to cover several empty slots.
  const weight = meals
    .filter((m) => active.includes(m) || m.id < 0)
    .reduce((n, m) => n + m.percent, 0);
  if (weight <= 0) return plan;
  const baseLoss = distance(totals, target);
  if (!swap && proportional) {
    // One multiplier per existing dish. Round only when evaluating displayed grams.
    const sources = active.map((m) => Object.entries(m.ingredients));
    const scales = active.map(() => 100);
    for (const step of [20, 5, 1]) {
      for (let pass = 0; pass < 30; pass++) {
        let changed = false;
        active.forEach((m, index) => {
          const rest = totals.map((v, i) => v - m.total[i]);
          const current = scales[index];
          for (const percent of [current - step, current + step]) {
            if (percent < 50 || percent > 175) continue;
            const ingredients = Object.fromEntries(
              sources[index].map(([key, value]) => [
                key,
                Math.max(1, Math.round((value * percent) / 100)),
              ]),
            );
            const total = nutrients(ingredients);
            const next = rest.map((v, i) => v + total[i]);
            if (distance(next, target) + 1e-12 >= distance(totals, target))
              continue;
            totals = next;
            Object.assign(m, { ingredients, total, manual: true });
            scales[index] = percent;
            changed = true;
          }
        });
        if (!changed) break;
      }
    }
    return distance(totals, target) + 1e-10 < baseLoss
      ? { ...plan, meals }
      : plan;
  }
  if (swap) {
    // Compare replacements at the same meal share, scoring the whole day.
    for (const m of active) {
      const aim = remaining.map((v, i) =>
        Math.max(target[i] * 0.01, (v * m.percent) / weight),
      );
      const rest = totals.map((v, i) => v - m.total[i]);
      let best = distance(totals, target);
      for (const id of matching(x.diet, groupFor(m.i), [], x.avoid)) {
        if (id === m.id) continue;
        const fit = portion(id, aim);
        const next = fit.total.map((v, i) => v + rest[i]);
        const affinity =
          Number(favs.includes(id)) +
          Number(x.likes.some((t) => catalog[id].tags.includes(t)));
        const loss =
          distance(next, target) *
          (1 - 0.02 * affinity - 0.06 * catalog[id].foodPriority);
        if (loss < best && distance(next, target) < distance(totals, target)) {
          best = loss;
          Object.assign(m, fit, { id, manual: true });
          totals = next;
        }
      }
    }
    if (!active.some((m) => plan.meals.find((o) => o.i === m.i)?.id !== m.id))
      return plan;
  }
  // Bounded coordinate descent in whole grams. Keep each dish recognizable.
  const vars = active.flatMap((m) => {
    const base = recipes[m.id].ingredients;
    const scale = recipes[m.id].simple
      ? 1
      : (remaining[0] * m.percent) / weight / nutrients(base)[0];
    return Object.entries(base).map(([k, g]) => {
      const unit = nutrients({ [k]: 1 });
      const lo = Math.max(1, Math.ceil(g * scale * 0.55)),
        hi = Math.max(lo, Math.floor(g * scale * 1.6));
      const value = Math.min(hi, Math.max(lo, m.ingredients[k]));
      m.ingredients[k] = value;
      return { m, k, lo, hi, unit };
    });
  });
  for (const m of active) m.total = nutrients(m.ingredients);
  totals = sum(meals);
  for (const step of [20, 8, 3, 1]) {
    for (let pass = 0; pass < 35; pass++) {
      let changed = false;
      for (const { m, k, lo, hi, unit } of vars) {
        let best = distance(totals, target),
          delta = 0;
        for (const move of [-step, step]) {
          const v = m.ingredients[k] + move;
          if (v < lo || v > hi) continue;
          const loss = distance(
            totals.map((n, i) => n + unit[i] * move),
            target,
          );
          if (loss < best - 1e-12) {
            best = loss;
            delta = move;
          }
        }
        if (delta) {
          changed = true;
          m.ingredients[k] += delta;
          totals = totals.map((n, i) => n + unit[i] * delta);
        }
      }
      if (!changed) break;
    }
  }
  for (const m of active) {
    m.total = nutrients(m.ingredients);
    m.manual = true;
  }
  return distance(sum(meals), target) + 1e-10 < baseLoss
    ? { ...plan, meals }
    : plan;
}
