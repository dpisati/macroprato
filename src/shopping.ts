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
    /Banana|Morango|Tomate|Abacate|Cenoura|Batata|Pimentão|Cebola|Brócolis|Espinafre|Abóbora|Limão/.test(
      k,
    )
  )
    return 0;
  if (/Frango|Tilápia|Patinho/.test(k)) return 1;
  if (/Tofu|Iogurte|Cottage|Bebida|Ovo/.test(k)) return 2;
  if (/Aveia|Pão|Arroz|Penne|Lentilha|Grão|Ervilha/.test(k)) return 3;
  return 4;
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
