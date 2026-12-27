import { recipes } from "./food.ts";
import { translator } from "./i18n.ts";
const normalize = (value: string) =>
  value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

const english = translator(false);
const aliases: Record<number, string> = {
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
  "Banana",
  "Morango",
  "Mirtilo",
  "Manga",
  "Limão",
  "Abacate",
  "Maçã",
  "Laranja",
  "Uva",
  "Kiwi",
]);
const searchText = recipes.map((a, id) =>
  normalize(
    [
      a.title,
      aliases[id] ?? "",
      Object.keys(a.ingredients).some((k) => fruit.has(k))
        ? "fruit fruits fruta frutas"
        : "",
      ...Object.keys(a.ingredients),
    ]
      .flatMap((s) => [s, english(s)])
      .join(" "),
  ),
);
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
  return (id: number) => terms.every((term) => searchText[id].includes(term));
}
