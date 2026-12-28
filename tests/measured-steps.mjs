import { test } from "node:test";
import assert from "node:assert/strict";
import { recipes } from "../src/food.ts";
import { translator } from "../src/i18n.ts";
import { measuredSteps } from "../src/measuredSteps.ts";
function render(id, pt = true, factor = 1) {
  const { title, steps, ingredients } = recipes[id];
  const amounts = Object.fromEntries(
    Object.entries(ingredients).map(([k, g]) => [k, g * factor]),
  );
  return measuredSteps(title, translator(pt)(steps), amounts, pt).join(" ");
}
test("Soy overnight oats follow the selected portion and batch in both languages", () => {
  assert.match(render(63), /157 mL de bebida de soja com 18 g de proteína/);
  assert.match(
    render(63, false, 2),
    /314 mL of soy milk with 36 g of soy protein/,
  );
  assert.match(render(63, true, 0.5), /22,5 g de aveia/);
});
test("Amounts apply to explicit ingredients, not halves or combined tofu", () => {
  assert.doesNotMatch(render(36), /metade da banana \(/);
  assert.doesNotMatch(render(148), /tipos de tofu \(/);
  assert.match(render(148), /tofu firme \(/);
  assert.doesNotMatch(render(146, false), /a little oil \(/);
});
test("Catalog instructions have measured steps in both languages", () => {
  for (const [id, r] of recipes.entries())
    if (!r.simple)
      for (const pt of [true, false]) {
        const text = render(id, pt);
        assert.match(text, /\d (g|mL)/, r.title);
        assert.doesNotMatch(text, /NaN|undefined|\) \(/, r.title);
      }
});
