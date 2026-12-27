// Approximate kitchen densities (g/mL). Reference: FAO/INFOODS Density Database v2.
// Similar products are estimates. Keep recipe, shopping and nutrient arithmetic in grams.
const density: Record<string, number> = {
  Leite: 1.03,
  "Bebida de soja": 1.02,
  "Leite de coco light": 1,
  "Creme de leite": 0.99,
  Azeite: 0.91,
  Shoyu: 1.12,
  "Molho de peixe": 1.2,
  "Molho inglês sem peixe": 1.1,
  Limão: 1.03,
};
const pieces: Record<string, number> = {
  Maçã: 182,
  Laranja: 130,
  Kiwi: 75,
  "Barra de cereal com chocolate ao leite": 25,
  Banana: 126,
  "Ovo sem casca": 50,
  "Clara de ovo": 33,
  "Tortilha integral vegana": 50,
  "Pão integral": 28,
  "Pão integral vegano": 28,
};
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
  if (!showPieces || !pieces[name] || grams < 1) return mass;
  const n = grams / pieces[name];
  const unit = name.startsWith("Pão")
    ? (pt ? "fatia" : "slice") + (n === 1 ? "" : "s")
    : pt
      ? "un."
      : n === 1
        ? "pc"
        : "pcs";
  return mass + " (≈ " + fmt(n, n < 0.1 ? 2 : 1) + " " + unit + ")";
}
