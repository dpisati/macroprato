import type { Weights } from "./prep.ts";
export const departments = [
  ["Produce", "Hortifruti"],
  ["Meat and fish", "Carnes e peixes"],
  ["Chilled and eggs", "Refrigerados e ovos"],
  ["Grains and bread", "Grãos e pães"],
  ["Pantry", "Despensa"],
];
// Cooked weight / trimmed raw weight. UFV guide, tables on pp. 35, 42, 55–56.
// Processing methods vary. Unmapped cooked ingredients remain ready-to-use weights.
const ratios: Record<string, [number, string, string]> = {
  "Arroz cozido": [2.86, "White rice, dry", "Arroz branco cru"],
  "Penne cozido": [2.7, "Penne, dry", "Penne seco"],
  "Frango cozido": [0.82, "Raw chicken breast", "Peito de frango cru"],
  "Patinho magro cozido": [0.74, "Lean ground beef, raw", "Patinho moído cru"],
  "Tilápia assada": [0.76, "Raw tilapia fillet", "Filé de tilápia cru"],
  "Batata cozida": [0.97, "Raw peeled potato", "Batata crua descascada"],
  "Brócolis cozido": [1.25, "Raw broccoli florets", "Brócolis cru em floretes"],
};
function department(k: string) {
  if (
    /Alho$|Pimenta-de-cheiro|Salsão|Gengibre|Chuchu|Coentro|Cebolinha|Salsinha|Champignon|Maçã|Laranja|Uva|Kiwi|Pepino|Repolho|Abobrinha|Berinjela|Couve-flor|Manjericão|Hortelã|Beterraba|Banana|Morango|Tomate|Abacate|Cenoura|Batata|Pimentão|Cebola|Brócolis|Espinafre|Abóbora|Limão|Aspargo|Mirtilo|Manga/.test(
      k,
    )
  )
    return 0;
  if (/hoki|Frango|Tilápia|Patinho|Atum|Camarão|Salmão/.test(k)) return 1;
  if (
    /Leite integral|Manteiga|Creme de leite|Massa folhada|Queijo|Edamame|Tofu|Iogurte|Cottage|Bebida|Clara de ovo|Ovo/.test(
      k,
    )
  )
    return 2;
  if (
    /Granola|Scone|Muffin|Croissant|Lamington|Macarrão|Aveia|Pão|Arroz|Penne|Lentilha|Grão|Ervilha|Tortilha|Quinoa|Feijão/.test(
      k,
    )
  )
    return 3;
  return 4;
}
// Edible portion, not whole untrimmed produce. FDA references and
// explicit kitchen assumptions are described alongside the list.
export const unitWeights: Record<string, number> = {
  "Scone de queijo": 95,
  "Pão de banana": 85,
  "Muffin de mirtilo": 100,
  "Croissant de manteiga": 65,
  "Lamington de chocolate e coco": 70,
  "Barra de proteína vegetal":68,
  Maçã: 182,
  Laranja: 130,
  Kiwi: 75,
  "Barra de cereal com chocolate ao leite": 25,
  Banana: 126,
  Abacate: 150,
  Morango: 147 / 8,
  Cebola: 148,
  Tomate: 148,
  Pimentão: 148,
  Cenoura: 78,
  "Batata cozida": 148,
  "Ovo sem casca": 50,
  "Clara de ovo": 33,
  "Pão integral": 28,
  "Pão integral vegano": 28,
  "Tortilha integral vegana": 50,
  Limão: 30,
};
export function approximateUnits(ingredient: string, buy: number, pt: boolean) {
  const weight = unitWeights[ingredient];
  if (!weight || buy <= 0) return null;
  const count = Math.ceil(buy / weight);
  const slices = ingredient.startsWith("Pão");
  const unit = pt
    ? slices
      ? count === 1
        ? "fatia"
        : "fatias"
      : "un."
    : slices
      ? count === 1
        ? "slice"
        : "slices"
      : count === 1
        ? "pc"
        : "pcs";
  return { text: "≈ " + count + " " + unit, weight, count };
}
export function shoppingName(ingredient: string, pt: boolean, translate: (name: string) => string) {
  if (ingredient === "Ovo sem casca") return pt ? "Ovos" : "Eggs";
  return translate(ingredient);
}

export function shopping(items: Weights, dates: string[]) {
  const period = [...dates].sort().join(",");
  return Object.entries(items).map(([ingredient, grams]) => {
    const factor = ratios[ingredient];
    const buy = factor ? Math.ceil(grams / factor[0] - 1e-9) : grams;
    return {
      ingredient,
      grams,
      buy,
      group: department(ingredient),
      factor,
      key: period + "|" + ingredient,
    };
  });
}

export function purchaseStatus(
  row: ReturnType<typeof shopping>[number],
  checks: Weights,
  first: string,
) {
  const key = "basket:" + first + "|" + row.ingredient;
  const bought = checks[key] ?? checks[row.key] ?? 0;
  const purchased = row.factor
    ? Math.ceil(bought / row.factor[0] - 1e-9)
    : bought;
  return {
    key,
    done: purchased >= row.buy,
    more: purchased > 0 ? Math.max(0, row.buy - purchased) : 0,
  };
}
