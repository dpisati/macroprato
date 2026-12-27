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
  empty: Meal[] | ((date: string) => Meal[]),
  includeEaten = false,
  excluded: string[] = [],
) {
  const keys = [...new Set(dates)].sort();
  if (keys.length < 2 || keys.length > 7) throw new RangeError("2–7 days");
  const batches = new Map<number, Batch>(),
    totals: Weights = {},
    boxes: Box[] = [],
    gaps: { date: string; i: number }[] = [];
  let eaten = 0;
  for (const date of keys) {
    for (const meal of calendar[date]?.meals ??
      (typeof empty === "function" ? empty(date) : empty)) {
      if (meal.id < 0) {
        gaps.push({ date, i: meal.i });
        continue;
      }
      if (meal.eaten && !includeEaten) {
        eaten++;
        continue;
      }
      if (excluded.includes(boxKey(date, meal))) continue;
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

export const boxKey = (date: string, m: Meal) => [date, m.i, m.id].join("/");

// Ingredient names retain the weighing state. Only combine compatible operations.
const methodNames = {
  portion: ["Weigh out", "Pesar"],
  cook: ["Cook together, then weigh", "Cozinhar em lote e pesar"],
  hydrate: ["Hydrate and drain", "Hidratar e escorrer"],
  shred: ["Shred", "Desfiar"],
  dice: ["Dice", "Cortar em cubos"],
  grate: ["Grate", "Ralar"],
  slice: ["Slice", "Fatiar"],
  sticks: ["Cut into sticks", "Cortar em palitos"],
  strips: ["Cut into strips", "Cortar em tiras"],
  mash: ["Mash", "Amassar"],
  blend: ["For blending", "Para bater"],
  chop: ["Chop", "Picar"],
  squeeze: ["Squeeze dry", "Espremer"],
  toast: ["Toast", "Torrar"],
  beat: ["Beat by serving", "Bater por porção"],
  wash: ["Wash", "Higienizar"],
  crumble: ["Crumble", "Esmigalhar"],
  grill: ["Pat dry and slice for grilling", "Secar e fatiar para grelhar"],
  bake: ["Bake and weigh", "Assar e pesar"],
  juice: ["Extract juice", "Extrair o suco"],
} as const;
type Method = keyof typeof methodNames;
const base: Record<string, Method> = {
  "Soja texturizada hidratada": "hydrate",
  "Tilápia assada": "bake",
  "Ovo sem casca": "beat",
  Cenoura: "grate",
  Cebola: "dice",
  Tomate: "chop",
  Morango: "wash",
  Espinafre: "wash",
  Limão: "juice",
  Abacate: "mash",
  Pimentão: "dice",
};
const cuts: Record<string, Record<number, Method>> = {
  "Frango cozido": {
    112: "dice",
    81: "dice",
    102: "dice",
    103: "dice",
    104: "dice",
    110: "dice",
    48: "shred",
    52: "shred",
    54: "dice",
    67: "dice",
    74: "strips",
    4: "shred",
    5: "shred",
    6: "dice",
    8: "dice",
    9: "shred",
    11: "shred",
    25: "strips",
    29: "dice",
    32: "shred",
    35: "shred",
    44: "shred",
  },
  "Batata cozida": {
    115: "sticks",
    48: "dice",
    53: "slice",
    73: "dice",
    5: "slice",
    7: "dice",
    10: "blend",
    18: "dice",
    20: "slice",
    28: "dice",
    44: "dice",
  },
  "Batata-doce cozida": { 9: "mash" },
  "Lentilha cozida": { 19: "mash" },
  "Soja texturizada hidratada": { 19: "squeeze" },
  Banana: {
    0: "mash",
    12: "mash",
    3: "blend",
    14: "blend",
    39: "blend",
    46: "slice",
  },
  Hortelã: { 59: "wash" },
  Mirtilo: { 38: "wash" },
  Manga: { 39: "blend" },
  "Ovo sem casca": {
    77: "portion",
    81: "portion",
    87: "portion",
    88: "portion",
    109: "portion",
    31: "portion",
    37: "portion",
    45: "portion",
  },
  "Pão integral": {
    47: "toast",
    62: "toast",
    72: "toast",
    26: "toast",
    31: "toast",
    37: "toast",
  },
  "Grão-de-bico cozido": { 30: "mash" },
  Abacate: { 29: "dice", 42: "dice" },
  Cenoura: { 32: "dice", 44: "dice", 15: "sticks", 57: "sticks" },
  Cebola: { 116: "grate", 117: "slice", 25: "strips", 43: "slice", 18: "strips" },
  Pimentão: {
    99: "portion",
    25: "strips",
    43: "slice",
    18: "strips",
    57: "strips",
    74: "strips",
  },
  Tomate: {
    100: "portion",
    26: "slice",
    43: "slice",
    448: "dice",
    53: "slice",
    73: "dice",
    5: "slice",
    19: "slice",
  },
  "Pão integral vegano": { 13: "toast" },
  "Tofu firme": {
    70: "crumble",
    57: "blend",
    59: "blend",
    69: "blend",
    13: "crumble",
    15: "blend",
    17: "blend",
    22: "grill",
    23: "dice",
  },
};
export function stages(batches: Batch[], pt: boolean) {
  const byFood = new Map<
    string,
    { total: number; parts: Map<Method, { id: number; g: number }[]> }
  >();
  for (const { id, totals } of batches) {
    for (const [food, g] of Object.entries(totals)) {
      const row = byFood.get(food) ?? {
        total: 0,
        parts: new Map<Method, { id: number; g: number }[]>(),
      };
      const method = cuts[food]?.[id] ?? base[food] ?? "portion";
      row.total += g;
      const part = row.parts.get(method) ?? [];
      part.push({ id, g });
      row.parts.set(method, part);
      byFood.set(food, row);
    }
  }
  return [...byFood]
    .map(([food, { total, parts }]) => {
      const start = / cozid[oa]$/.test(food)
        ? "cook"
        : base[food] === "hydrate"
          ? "hydrate"
          : null;
      return {
        food,
        total,
        start: start ? methodNames[start][+pt] : null,
        parts: [...parts].map(([method, uses]) => ({
          method,
          action: methodNames[method][+pt],
          uses,
          total: uses.reduce((n, u) => n + u.g, 0),
        })),
      };
    })
    .sort((a, b) => Number(!!b.start) - Number(!!a.start) || b.total - a.total);
}
