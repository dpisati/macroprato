import type { Calendar, Meal } from "./calendar.ts";
export type Weights = Record<string, number>;
export const grams = (values: Weights) =>
  Object.values(values).reduce((a, b) => a + b, 0);
type Box = { date: string; meal: Meal; weight: number };
type Batch = { id: number; totals: Weights; boxes: Box[] };
function add(totals: Weights, weights: Weights) {
  for (const [name, value] of Object.entries(weights))
    totals[name] = (totals[name] ?? 0) + value;
}
export function prep(
  calendar: Calendar,
  dates: string[],
  empty: Meal[],
  includeEaten = false,
) {
  const keys = [...new Set(dates)].sort();
  if (keys.length < 2 || keys.length > 7) throw new RangeError("2–7 days");
  const batches = new Map<number, Batch>(),
    totals: Weights = {},
    boxes: Box[] = [],
    gaps: { date: string; i: number }[] = [];
  let eaten = 0;
  for (const date of keys) {
    for (const meal of calendar[date]?.meals ?? empty) {
      if (meal.id < 0) {
        gaps.push({ date, i: meal.i });
        continue;
      }
      if (meal.eaten && !includeEaten) {
        eaten++;
        continue;
      }
      const batch = batches.get(meal.id) ?? {
        id: meal.id,
        totals: {},
        boxes: [] as Box[],
      };
      const box = { date, meal, weight: grams(meal.ingredients) };
      add(totals, meal.ingredients);
      add(batch.totals, meal.ingredients);
      batch.boxes.push(box);
      boxes.push(box);
      batches.set(meal.id, batch);
    }
  }
  return { totals, boxes, batches: [...batches.values()], gaps, eaten };
}
