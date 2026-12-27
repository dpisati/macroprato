// Keep nutrient storage in kcal/P/C/F order. Change only the order rendered.
export const macroOrder = [0, 2, 1] as const;
export const nutrientOrder = [0, 1, 3, 2] as const;
export function inMacroOrder<T>(
  values: T[],
  render: (value: T, index: number) => React.ReactNode,
) {
  return (values.length === 3 ? macroOrder : nutrientOrder).map((i) =>
    render(values[i], i),
  );
}
export function macroLegend(target: number[], pt: boolean) {
  const [energy, protein, carbs] = target;
  const first = energy ? (100 * protein * 4) / energy : 0;
  const second = energy ? first + (100 * carbs * 4) / energy : 0;
  // Distribute rounding across the largest remainders so labels total 100%.
  const exact = [first, second - first, energy ? 100 - second : 0];
  const labels = pt
    ? ["Proteína", "Carboidratos", "Gordura"]
    : ["Protein", "Carbs", "Fat"];
  const shares = exact.map(Math.floor);
  const remainder = (energy ? 100 : 0) - shares.reduce((sum, n) => sum + n, 0);
  const byFraction = [0, 1, 2].sort(
    (a, b) => exact[b] - shares[b] - (exact[a] - shares[a]),
  );
  for (const index of byFraction.slice(0, remainder)) shares[index]++;
  const colors = ["#f47e53", "#edb731", "#9870dc"];
  const gradient =
    energy > 0
      ? `conic-gradient(${colors[0]} 0 ${first}%, ${colors[1]} ${first}% ${second}%, ${colors[2]} ${second}% 100%)`
      : "transparent";
  return { energy, first, second, exact, labels, shares, colors, gradient };
}
