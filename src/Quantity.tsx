import { measure, pieceCount, ingredientMeasures } from "./measure";
import { translator } from "./i18n";

export function IngredientPortion({
  food,
  grams,
  pt,
  label,
}: {
  food: string;
  grams: number;
  pt: boolean;
  label: string;
}) {
  const { mass, household } = ingredientMeasures(food, grams, pt);
  return (
    <span className="ingredient-portion">
      <span className="ingredient-name">{label}</span>
      <span className="unit-estimate">{household}</span>
      <span className="metric-amount">{mass}</span>
    </span>
  );
}

export function Quantity({
  food,
  grams,
  pt,
  units,
  approx = false,
  previous,
}: {
  food: string;
  grams: number;
  pt: boolean;
  units?: string;
  approx?: boolean;
  previous?: number;
}) {
  const count = units ?? pieceCount(food, grams, pt);
  return (
    <span className="quantity-pair">
      {count && <span className="unit-estimate">{count}</span>}
      <span className="metric-amount">
        {previous !== undefined && <>{measure(food, previous, pt, false)} → </>}
        {approx ? "≈ " : ""}
        {measure(food, grams, pt, false)}
      </span>
    </span>
  );
}

export function PortionList({
  items,
  pt,
}: {
  items: Record<string, number>;
  pt: boolean;
}) {
  const t = translator(pt);
  return (
    <span className="portion-list">
      {Object.entries(items).map(([name, g]) => (
        <span key={name}>
          <span>{t(name)}</span>
          <Quantity food={name} grams={g} pt={pt} />
        </span>
      ))}
    </span>
  );
}
