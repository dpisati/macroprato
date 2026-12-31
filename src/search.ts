import { recipes, allRecipes } from "./food.ts";
import { translator } from "./i18n.ts";
export const normalize = (value: string) =>
  value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

const english = translator(false);
const aliases: Record<number, string> = {
  "129":
    "nz new zealand nova zelândia café cafeteria coffee shop brunch toasted muesli seeds aveia sementes",
  "130":
    "nz new zealand nova zelândia café cafeteria coffee shop brunch nuts berries almond muesli castanhas",
  "131":
    "nz new zealand nova zelândia café cafeteria coffee shop brunch yogurt muesli dairy",
  "132":
    "nz new zealand nova zelândia café cafeteria coffee shop brunch chocolate muesli berries",
  "133":
    "nz new zealand nova zelândia café cafeteria coffee shop brunch scones savoury",
  "134":
    "nz new zealand nova zelândia café cafeteria coffee shop brunch banana loaf",
  "135":
    "nz new zealand nova zelândia café cafeteria coffee shop brunch muffins berries",
  "136":
    "nz new zealand nova zelândia café cafeteria coffee shop brunch pastry",
  "137":
    "nz new zealand nova zelândia café cafeteria coffee shop brunch coffee espresso",
  "138":
    "nz new zealand nova zelândia café cafeteria coffee shop brunch lamingtons cake",
  "139": "snack lanche protein bars barrinha de proteína chocolate soy soja",
  "140": "snack lanche yoghurt yogurt iogurte",
  "141": "snack lanche popcorn pipoca",
  "118": "snack lanche apples",
  "119": "snack lanche bananas",
  "120": "snack lanche nuts nut castanhas almonds",
  "121": "snack lanche granola bars cereal bars muesli bar barrinha cereais",
  "122": "snack lanche chocolate",
  "123": "snack lanche chocolate",
  "124": "snack lanche oranges",
  "125": "snack lanche grapes",
  "126": "snack lanche strawberries",
  "127": "snack lanche kiwi",
  "128": "snack lanche nuts nut castanhas peanuts",
  112: "NZ New Zealand Nova Zelândia murgh makhani curry takeaway",
  113: "NZ New Zealand Nova Zelândia pad thay shrimp noodles tailandês",
  114: "NZ New Zealand Nova Zelândia beef mince & cheese bakery empada",
  115: "NZ New Zealand Nova Zelândia fish & chips peixe batata frita",
  116: "NZ New Zealand Nova Zelândia mince sausage rolls bakery",
  117: "NZ New Zealand Nova Zelândia toasted sandwich sanduíche queijo quente",
};
// Culinary fruit, including avocado and lime juice. Use ingredient keys, not titles.
const fruit = new Set([
  "Banana-da-terra",
  "Banana",
  "Morango",
  "Mirtilo",
  "Manga",
  "Limão",
  "Abacate",
  "Granola de cacau e framboesa",
  "Pão de banana",
  "Muffin de mirtilo",
  "Maçã",
  "Laranja",
  "Uva",
  "Kiwi",
]);
export const containsFruit = (ingredients: object) =>
  Object.keys(ingredients).some((key) => fruit.has(key));
const textFor = (a: (typeof recipes)[number], id: number) =>
  normalize(
    [
      a.title,
      aliases[id] ?? "",
      containsFruit(a.ingredients) ? "fruit fruits fruta frutas" : "",
      ...Object.keys(a.ingredients),
      ...(a.sources ?? []),
    ]
      .flatMap((s) => [s, english(s)])
      .join(" "),
  );
const searchText = recipes.map(textFor);
export function recipeQuery(query: string) {
  const terms = normalize(query)
    .split(/[^a-z0-9]+/)
    .filter(
      (word) =>
        word && !["de", "do", "da", "com", "e", "and", "with"].includes(word),
    )
    .map((word) =>
      word === "potatoes" ? "potato" : word.replace(/([aeiou])s$/, "$1"),
    );
  return (id: number) =>
    terms.every((term) =>
      (searchText[id] ?? textFor(allRecipes[id], id)).includes(term),
    );
}
