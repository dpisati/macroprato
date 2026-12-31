
import { avoidKeys } from "./avoid.ts";
import { nutrients, recipes, allRecipes, type Recipe } from "./food.ts";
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
  slot === 0 ? 0 : slot === 2 ? 2 : slot === 4 || slot >= 6 ? 3 : 1;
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
  0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 1, 1, 0, 0, 3, 2, 5, 4, 5, 5, 5, 5, 5, 0,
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
  ["Animal-based snacks", "Lanches de origem animal"],
  ["Plant-based snacks", "Lanches vegetais"],
  ["Fruit", "Frutas"],
  ["Meat", "Carnes"],
  ["Vegetables", "Legumes e verduras"],
  ["Nuts", "Castanhas"],
  ["Legumes", "Leguminosas"],
  ["Bread", "Pães"],
  ["Yoghurt", "Iogurte"],
];
// Keep persisted tag IDs stable while surfacing broad groups first.
const featured = [29, 30, 2, 4, 3, 31, 5, 6, 32, 33, 34, 35];
export const tagOrder = [
  ...featured,
  ...tags.map((_, i) => i).filter((i) => !featured.includes(i)),
];
export function classify(recipe: Recipe, id: number) {
  const { ingredients } = recipe;
  const contains = (...keys: string[]) =>
    keys.some((k) => Object.hasOwn(ingredients, k));
  const dairy = contains(
    "Queijo muçarela",
    "Iogurte natural desnatado",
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
  // Ranking preference only, never a medical rating or a dietary exclusion.
  const packagedTreat = contains(
    "Barra de cereal com chocolate ao leite",
    "Barra de proteína vegetal",
    "Chocolate ao leite",
    "Chocolate amargo sem leite",
    "Muffin de mirtilo",
    "Lamington de chocolate e coco",
    "Croissant de manteiga",
    "Massa folhada com manteiga",
    "Pão de banana",
  );
  // The category is for fruit dishes. Free text still finds garnishes,
  // sides and packaged products. Skip eggs with a fruit side and cocoa
  // desserts where banana is a binder.
  const fruitDish = level !== 0 &&
    (recipe.personal || ![47, 72, 105, 107].includes(id)) &&
    contains("Maçã", "Banana", "Morango", "Laranja", "Kiwi", "Uva", "Mirtilo", "Manga");
  const produce = contains(
    "Maçã",
    "Banana",
    "Morango",
    "Laranja",
    "Kiwi",
    "Uva",
    "Mirtilo",
    "Manga",
    "Brócolis cozido",
    "Cenoura",
    "Espinafre",
    "Tomate",
    "Abobrinha",
    "Abacate",
    "Repolho",
    "Pepino",
  );
  const staples = contains(
    "Aveia",
    "Pão integral",
    "Pão integral vegano",
    "Lentilha cozida",
    "Grão-de-bico cozido",
    "Feijão preto cozido",
    "Feijão branco cozido",
    "Tofu firme",
    "Amêndoas",
    "Amendoim torrado",
    "Iogurte grego natural zero",
    "Pipoca sem óleo e sem sal",
  );
  const foodPriority = packagedTreat ? -1 : produce || staples ? 1 : 0;
  const primary = recipe.personal ? 1 : kind[id];
  const flags = [
    primary === 0,
    !recipe.personal && primary !== 0,
    contains("Filé de hoki cru", "Tilápia assada", "Atum em água escorrido", "Salmão assado"),
    contains("Patinho magro cozido"),
    contains("Frango cozido"),
    level === 2 && !recipe.personal,
    egg,
    [0, 12, 50, 155].includes(id),
    contains("Aveia", "Granola tostada de aveia e sementes"),
    contains("Banana", "Pão de banana"),
    contains("Tofu firme", "Tofu defumado"),
    contains("Arroz cozido"),
    contains("Lentilha cozida"),
    contains("Grão-de-bico cozido"),
    contains(
      "Barra de proteína vegetal",
      "Soja texturizada hidratada",
      "Tofu firme",
      "Tofu defumado",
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
    recipe.personal
      ? Object.keys(ingredients).some((k) => k.startsWith("Granola"))
      : recipe.title.includes("Granola"),
    !recipe.personal && !!recipe.simple && !!recipe.groups,
    !!recipe.simple &&
      Object.keys(ingredients).every((k) =>
        ["Whey", "Leite integral", "Iogurte grego natural zero"].includes(k),
      ),
    !!recipe.simple &&
      level === 2 &&
      (!recipe.groups || recipe.groups.includes(1)),
    fruitDish,
    contains("Patinho magro cozido", "Frango cozido"),
    contains("Brócolis cozido", "Cenoura", "Espinafre", "Tomate", "Abobrinha", "Repolho", "Pepino", "Abóbora cozida"),
    contains("Castanha-de-caju", "Amêndoas"),
    contains("Lentilha cozida", "Grão-de-bico cozido", "Feijão preto cozido", "Feijão-fradinho cozido", "Feijão branco cozido", "Edamame cozido sem casca"),
    contains("Pão integral", "Pão integral vegano"),
    contains("Iogurte natural desnatado", "Iogurte grego natural zero"),
  ];
  const recipeTags = flags.flatMap((v, i) => (v ? [i] : []));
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
    foodPriority,
    avoid: avoidKeys(recipe, recipeTags),
    groups:
      recipe.groups ??
      (recipe.simple ? [1] : mealGroups[id].split("").map(Number)),
    tags: recipeTags,
  };
}
const standard = recipes.map(classify);
export const personalCatalog = new Map<number, number>();
export { standard as catalog, catalog as allCatalog };
const catalog: Record<number, ReturnType<typeof classify>> = {
  ...standard,
};
// Automatic suggestions use vetted recipes only. Personal meals are explicit choices.
export function selectable(diet: number, avoid?: string[]) {
  return [
    ...matching(diet, -1, [], avoid),
    ...[...personalCatalog.keys()].filter((id) => compatible(id, diet, avoid)),
  ];
}
export function compatible(id: number, diet = 0, avoid?: string[]) {
  return (
    !!catalog[id] &&
    !avoid?.some((k) => catalog[id].avoid.has(k)) &&
    (!diet ||
      (personalCatalog.get(id) ?? -1) < 0 ||
      personalCatalog.get(id) === diet) &&
    (diet === 4
      ? !catalog[id].redMeat
      : diet === 5
        ? !catalog[id].seafood
        : diet === 3
          ? catalog[id].level > 0 ||
            catalog[id].primary === 2 ||
            (personalCatalog.has(id) &&
              catalog[id].seafood &&
              !catalog[id].redMeat &&
              !("Frango cozido" in allRecipes[id].ingredients))
          : catalog[id].level >= diet)
  );
}
export function matching(
  diet: number,
  group: number,
  filters: number[] = [],
  avoid?: string[],
) {
  return standard
    .filter(
      (c) =>
        compatible(c.id, diet, avoid) &&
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
export function preferenceScore(
  id: number,
  { likes, preferredFoods }: { likes?: number[]; preferredFoods?: string[] },
) {
  return (
    catalog[id].tags.filter((t) => likes?.includes(t)).length +
    (preferredFoods?.filter((k) => Object.hasOwn(allRecipes[id].ingredients, k))
      .length ?? 0)
  );
}
export function preferredFirst(
  ids: number[],
  likes: number[] = [],
  preferredFoods?: string[],
) {
  if (!likes.length && !preferredFoods?.length) return ids;
  const score = (id: number) => preferenceScore(id, { likes, preferredFoods });
  return [...ids].sort((a, b) => score(b) - score(a));
}

// Use the same precision as the serving labels. Preferences break ties.
export function proteinFirst(
  ids: number[],
  likes: number[],
  digits: 0 | 1,
  preferredFoods?: string[],
) {
  const label = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: digits,
    useGrouping: false,
  });
  const ranked = preferredFirst(ids, likes, preferredFoods).map((id) => ({
    id,
    grams: Number(label.format(nutrients(allRecipes[id].ingredients)[1])),
  }));
  return ranked.sort((a, b) => b.grams - a.grams).map(({ id }) => id);
}
