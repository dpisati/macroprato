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

// Each wedge spans its target's energy share. Only the achieved portion is saturated.
export function progressPie(total: number[], target?: number[]) {
  if (
    !target ||
    ![1, 2, 3].every((i) => Number.isFinite(target[i]) && target[i] > 0)
  )
    return null;
  const weights = [target[1] * 4, target[2] * 4, target[3] * 9];
  const energy = weights.reduce((a, b) => a + b, 0);
  const { colors } = macroLegend(target, false);
  let cursor = 0;
  const stops = macroOrder.map((i, n) => {
    const start = cursor;
    cursor = n === 2 ? 100 : start + (weights[i] * 100) / energy;
    const fraction = Math.max(0, total[i + 1] / target[i + 1]);
    const end = start + (cursor - start) * Math.min(1, fraction);
    const color = colors[i];
    return (
      color +
      " " +
      start +
      "% " +
      end +
      "%, " +
      color +
      "52 " +
      end +
      "% " +
      cursor +
      "%"
    );
  });
  return {
    gradient: "conic-gradient(" + stops.join(", ") + ")",
    percentages: weights.map((_, i) =>
      Math.round((total[i + 1] * 100) / target[i + 1]),
    ),
  };
}
