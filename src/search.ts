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
  const terms = normalize(query).split(/\s+/);
  return (id: number) => terms.every((term) => searchText[id].includes(term));
}
