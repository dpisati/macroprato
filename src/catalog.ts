import { nutrients, recipes } from "./food.ts";
// Classes are ordered from least to most restrictive. Existing ids stay stable.
export const kinds = [
  ["Sweet", "Doce"],
  ["Savory", "Salgado"],
  ["Fish", "Peixe"],
  ["Beef", "Carne bovina"],
  ["Chicken", "Frango"],
  ["Plant-based", "Vegetal"],
  ["Eggs", "Ovos"],
];
export const groups = [
  ["Breakfast", "Café da manhã"],
  ["Snacks", "Lanches"],
  ["Lunch", "Almoço"],
  ["Dinner", "Jantar"],
];
export const groupFor = (slot: number) =>
  slot === 0 ? 0 : slot === 2 ? 2 : slot === 4 ? 3 : 1;
export const diets = [
  ["Everything · Omnivore", "Tudo · Onívora"],
  ["Vegetarian", "Vegetariana"],
  ["Vegan", "Vegana"],
  ["Pescatarian", "Pescetariana"],
  ["No red meat", "Sem carne vermelha"],
  ["No seafood", "Sem peixes e frutos do mar"],
];
const kind = [
  0, 0, 1, 0, 4, 4, 4, 2, 4, 4, 3, 4, 0, 5, 0, 5, 5, 5, 5, 5, 6, 0, 5, 5, 5, 4,
  2, 5, 2, 4, 5, 6, 4, 5, 2, 4, 0, 6, 0, 0, 5, 3, 2, 2, 4, 4, 0, 6, 4, 3, 0, 0,
  4, 6, 4, 5, 5, 5, 5, 5, 5, 0, 1, 0, 0, 5, 5, 4, 3, 5, 5, 5, 6, 5, 4, 5, 5, 3,
  2, 6, 5, 4, 4, 6, 3, 1, 2, 6, 6, 6, 0, 6, 5, 1, 5, 5, 5, 5, 5, 3, 2, 3, 4, 4,
  4, 0, 0, 0, 1, 6, 4, 5, 4, 2, 3, 2, 3, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0,
  0, 0, 0, 1, 0, 0, 1, 1, 0,
];
const mealGroups = [
  "01",
  "01",
  "01",
  "01",
  "01",
  "013",
  "23",
  "23",
  "23",
  "23",
  "23",
  "23",
  "01",
  "01",
  "01",
  "01",
  "23",
  "23",
  "23",
  "123",
  "0123",
  "01",
  "23",
  "23",
  "23",
  "23",
  "012",
  "23",
  "23",
  "23",
  "123",
  "023",
  "23",
  "23",
  "23",
  "123",
  "01",
  "01",
  "01",
  "01",
  "23",
  "23",
  "23",
  "23",
  "23",
  "23",
  "01",
  "01",
  "23",
  "23",
  "01",
  "01",
  "012",
  "023",
  "23",
  "23",
  "23",
  "1",
  "23",
  "23",
  "123",
  "01",
  "01",
  "01",
  "01",
  "23",
  "23",
  "23",
  "23",
  "23",
  "01",
  "1",
  "01",
  "23",
  "23",
  "23",
  "23",
  "23",
  "12",
  "123",
  "23",
  "23",
  "12",
  "023",
  "23",
  "23",
  "23",
  "01",
  "02",
  "01",
  "01",
  "013",
  "23",
  "23",
  "1",
  "1",
  "13",
  "23",
  "23",
  "23",
  "23",
  "23",
  "23",
  "23",
  "23",
  "1",
  "01",
  "1",
  "01",
  "02",
  "23",
  "1",
  "23",
  "23",
  "23",
  "23",
  "12",
  "012",
];
export const tags = [
  ...kinds,
  ["Pancakes", "Panquecas"],
  ["Oats", "Aveia"],
  ["Banana", "Banana"],
  ["Tofu", "Tofu"],
  ["Rice", "Arroz"],
  ["Lentils", "Lentilha"],
  ["Chickpeas", "Grão-de-bico"],
  ["Soy", "Soja"],
  ["Sandwiches", "Sanduíches"],
  ["Potatoes", "Batata"],
  ["Strawberries", "Morango"],
  ["Pasta", "Massas"],
  ["Dairy", "Laticínios"],
  ["Smoothies", "Vitaminas"],
  ["Shrimp", "Camarão"],
  ["Beans", "Feijão"],
  ["Soups", "Sopas"],
  ["Wraps", "Wraps"],
  ["Granola", "Granola"],
  ["NZ café", "Café NZ"],
];
export const catalog = recipes.map(({ ingredients }, id) => {
  const contains = (...keys: string[]) =>
    keys.some((k) => Object.hasOwn(ingredients, k));
  const dairy = contains(
    "Leite integral",
    "Scone de queijo",
    "Pão de banana",
    "Muffin de mirtilo",
    "Croissant de manteiga",
    "Lamington de chocolate e coco",
    "Chocolate ao leite",
    "Barra de cereal com chocolate ao leite",
    "Queijo cheddar",
    "Massa folhada com manteiga",
    "Manteiga",
    "Creme de leite",
    "Queijo feta",
    "Queijo coalho",
    "Cottage",
    "Whey",
    "Iogurte grego natural zero",
  );
  const egg = contains(
    "Pão de banana",
    "Muffin de mirtilo",
    "Lamington de chocolate e coco",
    "Ovo sem casca",
    "Clara de ovo",
  );
  const level = contains(
    "Filé de hoki cru",
    "Frango cozido",
    "Tilápia assada",
    "Patinho magro cozido",
    "Atum em água escorrido",
    "Camarão cozido",
    "Salmão assado",
  )
    ? 0
    : dairy || egg
      ? 1
      : 2;
  const primary = kind[id];
  const flags = [
    primary === 0,
    primary !== 0,
    primary === 2 && !contains("Camarão cozido"),
    primary === 3,
    primary === 4,
    level === 2,
    egg,
    [0, 12, 50].includes(id),
    contains("Aveia", "Granola tostada de aveia e sementes"),
    contains("Banana", "Pão de banana"),
    contains("Tofu firme"),
    contains("Arroz cozido"),
    contains("Lentilha cozida"),
    contains("Grão-de-bico cozido"),
    contains(
      "Soja texturizada hidratada",
      "Tofu firme",
      "Shoyu",
      "Edamame cozido sem casca",
      "Bebida de soja",
      "Proteína isolada de soja",
    ),
    [4, 19, 26, 52, 58, 82, 117].includes(id),
    contains("Batata cozida", "Batata-doce cozida"),
    contains("Morango"),
    contains("Penne cozido", "Macarrão de arroz cozido"),
    dairy,
    [3, 14, 39, 51, 64].includes(id),
    contains("Camarão cozido"),
    contains(
      "Feijão preto cozido",
      "Feijão-fradinho cozido",
      "Feijão branco cozido",
    ),
    [10, 23, 24, 32, 33, 44, 59, 69, 75, 96].includes(id),
    [25, 35, 42, 49, 65, 89].includes(id),
    recipes[id].title.includes("Granola"),
    !!recipes[id].groups,
  ];
  return {
    id,
    level,
    redMeat: contains("Patinho magro cozido"),
    seafood: contains(
      "Filé de hoki cru",
      "Tilápia assada",
      "Atum em água escorrido",
      "Camarão cozido",
      "Salmão assado",
    ),
    primary,
    groups:
      recipes[id].groups ??
      (recipes[id].simple ? [1] : mealGroups[id].split("").map(Number)),
    tags: flags.flatMap((v, i) => (v ? [i] : [])),
  };
});
export function compatible(id: number, diet = 0) {
  return (
    !!catalog[id] &&
    (diet === 4
      ? !catalog[id].redMeat
      : diet === 5
        ? !catalog[id].seafood
        : diet === 3
          ? catalog[id].level > 0 || catalog[id].primary === 2
          : catalog[id].level >= diet)
  );
}
export function matching(diet: number, group: number, filters: number[] = []) {
  return catalog
    .filter(
      (c) =>
        compatible(c.id, diet) &&
        (group < 0 || c.groups.includes(group)) &&
        filters.every((f) => c.tags.includes(f)),
    )
    .map((c) => c.id);
}

export function matchesTags(id: number, selected: number[], any: boolean) {
  const has = (tag: number) => catalog[id].tags.includes(tag);
  return !selected.length || (any ? selected.some(has) : selected.every(has));
}

/** Stable sorting preserves catalog order for equal scores. */
export function preferredFirst(ids: number[], likes: number[] = []) {
  if (!likes.length) return ids;
  const preferred = new Set(likes);
  const score = (id: number) =>
    catalog[id].tags.filter((tag) => preferred.has(tag)).length;
  return [...ids].sort((a, b) => score(b) - score(a));
}

// Use the same precision as the serving labels. Preferences break ties.
export function proteinFirst(ids: number[], likes: number[], digits: 0 | 1) {
  const label = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: digits,
    useGrouping: false,
  });
  const ranked = preferredFirst(ids, likes).map((id) => ({
    id,
    grams: Number(label.format(nutrients(recipes[id].ingredients)[1])),
  }));
  return ranked.sort((a, b) => b.grams - a.grams).map(({ id }) => id);
}
