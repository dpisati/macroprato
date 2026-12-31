// Approximate kitchen densities (g/mL). Reference: FAO/INFOODS Density Database v2.
// Similar products are estimates. Keep recipe, shopping and nutrient arithmetic in grams.
export const density: Record<string, number> = {
  "Leite integral": 1.03,
  "Café espresso": 1,
  "Bebida de soja": 1.02,
  "Leite de coco light": 1,
  "Creme de leite": 0.99,
  Azeite: 0.91,
  Shoyu: 1.12,
  "Molho de peixe": 1.2,
  "Molho inglês sem peixe": 1.1,
  Limão: 1.03,
};
import { unitWeights } from "./shopping.ts";
export function ingredientMeasures(food: string, grams: number, pt: boolean) {
  const mass =
    grams.toLocaleString(pt ? "pt-BR" : "en-US", {
      maximumFractionDigits: 1,
    }) + " g";
  const household = density[food]
    ? "≈ " + measure(food, grams, pt, false)
    : pieceCount(food, grams, pt);
  return { mass, household };
}

export function measure(
  name: string,
  grams: number,
  pt: boolean,
  showPieces = true,
) {
  const fmt = (n: number, digits = 1) =>
    n.toLocaleString(pt ? "pt-BR" : "en-US", { maximumFractionDigits: digits });
  if (density[name])
    return fmt(grams / density[name], grams < 10 ? 1 : 0) + " mL";
  const mass = fmt(grams) + " g";
  const count = showPieces ? pieceCount(name, grams, pt) : "";
  return count ? count + " · " + mass : mass;
}
export function pieceCount(name: string, grams: number, pt: boolean) {
  const weight = unitWeights[name];
  if (!weight || grams <= 0 || density[name] || name === "Batata cozida")
    return "";
  const n = grams / weight;
  const unit = name.startsWith("Pão")
    ? (pt ? "fatia" : "slice") + (n === 1 ? "" : "s")
    : pt
      ? "un."
      : n === 1
        ? "pc"
        : "pcs";
  return (
    "≈ " +
    n.toLocaleString(pt ? "pt-BR" : "en-US", {
      maximumFractionDigits: n < 0.1 ? 2 : 1,
    }) +
    " " +
    unit
  );
}
