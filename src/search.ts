import { recipes } from "./food.ts";
import { translator } from "./i18n.ts";
const normalize = (value: string) =>
  value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

const english = translator(false);
const searchText = recipes.map((a) =>
  normalize(
    [a.title, ...Object.keys(a.ingredients)]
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
