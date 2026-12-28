import { builtInFoods, personalNames, type Recipe } from "./food.ts";

// IDs are persisted independently of the language or position in the picker.
// Use curated tags for composite foods too (e.g. whey, pastries and tahini).
type Rule = [string, string, string, RegExp, number?];
export const avoidOptions: Rule[] = [
  [
    "cilantro",
    "Cilantro / coriander",
    "Coentro",
    /\b(coentro|cilantro|coriander)\b/,
  ],
  ["cumin", "Cumin", "Cominho", /\b(cominho|cumin|garam masala|curry)\b/],
  ["peanut", "Peanuts", "Amendoim", /\b(amendoim|amendoins|peanuts?)\b/],
  [
    "milk",
    "Milk & dairy",
    "Leite e derivados",
    /\b(whey|caseina|laticinios|milk|leite|cheese|queijo|iogurte|yogh?urt|cottage|butter|manteiga|cream)\b/,
    19,
  ],
  ["soup", "Soups", "Sopas", /\b(sopas?|soups?|gazpacho)\b/, 23],
  ["egg", "Eggs", "Ovos", /\b(ovos?|eggs?)\b/, 6],
  [
    "nuts",
    "Tree nuts",
    "Castanhas e nozes",
    /\b(almonds?|amendoas?|castanhas?|nozes|nuts?|walnuts?|cashews?|pistache|avelas?)\b/,
  ],
  ["soy", "Soy", "Soja", /\b(soy|soya|soja|shoyu|tofu|edamame)\b/, 14],
  [
    "wheat",
    "Wheat",
    "Trigo",
    /\b(wheat|trigo|pao|paes|bread|tortilha|tortilla|penne|panko|massa folhada|croissant|muffin|scone|lamington)\b/,
  ],
  ["sesame", "Sesame", "Gergelim", /\b(gergelim|sesame|tahini|tahine)\b/],
  [
    "fish",
    "Fish",
    "Peixe",
    /\b(fish|peixe|hoki|tilapia|atum|tuna|salmao|salmon)\b/,
    2,
  ],
  [
    "shellfish",
    "Shellfish",
    "Crustáceos e moluscos",
    /\b(camaroes|camarao|shrimp|prawns?|crab|mussels?|lula|ostras?)\b/,
    21,
  ],
  ["onion", "Onion", "Cebola", /\b(cebolas?|onions?)\b/],
  ["garlic", "Garlic", "Alho", /\b(alho|garlic)\b/],
  [
    "mushroom",
    "Mushrooms",
    "Cogumelos",
    /\b(champignons?|cogumelos?|mushrooms?)\b/,
  ],
  [
    "pepper",
    "Bell peppers",
    "Pimentão",
    /\b(pimentao|pimentoes|bell peppers?|capsicum)\b/,
  ],
  ["broccoli", "Broccoli", "Brócolis", /\b(brocolis|broccoli)\b/],
  ["avocado", "Avocado", "Abacate", /\b(abacate|avocados?)\b/],
];
const allergens = new Set([
  "peanut",
  "milk",
  "egg",
  "nuts",
  "soy",
  "wheat",
  "sesame",
  "fish",
  "shellfish",
]);
export const allergyOptions = avoidOptions.filter(([key]) =>
  allergens.has(key),
);
export function validAllergies(value: unknown) {
  return (
    value === undefined ||
    (Array.isArray(value) &&
      value.length <= allergens.size &&
      value.every((k) => allergens.has(k)))
  );
}
export function exclusions({
  avoid,
  allergies,
}: {
  avoid?: string[];
  allergies?: string[];
}) {
  return allergies?.length
    ? [...new Set([...(avoid ?? []), ...allergies])]
    : avoid;
}
const keys = new Set(avoidOptions.map(([id]) => id));
export function validAvoid(value: unknown) {
  return (
    value === undefined ||
    (Array.isArray(value) &&
      value.length <= keys.size + builtInFoods.size &&
      value.every(
        (k) =>
          typeof k === "string" &&
          (keys.has(k) ||
            (k.startsWith("food:") && builtInFoods.has(k.slice(5)))),
      ))
  );
}
export function avoidKeys(recipe: Recipe, tags: number[]) {
  const items = Object.keys(recipe.ingredients);
  const text = [recipe.title, ...items, recipe.steps]
    .map((k) => personalNames.get(k) ?? k)
    .join(" ")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(
      /\b(leite de coco|coconut milk|sem leite nem ovos|sem ovos|sem leite|peanut butter|manteiga de amendoim|molho ingles sem peixe)\b/g,
      (m) => (m.includes("peanut") || m.includes("amendoim") ? "peanut" : ""),
    );
  return new Set([
    ...items.map((k) => "food:" + k),
    ...avoidOptions
      .filter(
        ([, , , re, tag]) =>
          (tag !== undefined && tags.includes(tag)) || re.test(text),
      )
      .map(([id]) => id),
  ]);
}
