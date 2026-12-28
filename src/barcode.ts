// GTIN-8, UPC-A, EAN-13 and GTIN-14 use a modulo-10 check digit.
export function validCode(code: string) {
  if (!/^(?:\d{8}|\d{12,14})$/.test(code) || /^0+$/.test(code)) return false;
  return (
    [...code]
      .reverse()
      .reduce((sum, d, i) => sum + Number(d) * (i % 2 ? 3 : 1), 0) %
      10 ===
    0
  );
}
function numeric(v: unknown, max: number) {
  if (
    typeof v !== "number" &&
    !(typeof v === "string" && /^\d+(?:\.\d+)?$/.test(v))
  )
    return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= max ? n : undefined;
}
export function readProduct(code: string, raw: unknown) {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  if (
    typeof item.code !== "string" ||
    item.code.replace(/^0+/, "") !== code.replace(/^0+/, "")
  )
    return null;
  const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const title =
    text(item.product_name) ||
    text(item.product_name_en) ||
    text(item.product_name_pt);
  const brand = text(item.brands).split(",")[0];
  const name = [
    title,
    brand && !title.toLowerCase().includes(brand.toLowerCase()) ? brand : "",
  ]
    .filter(Boolean)
    .join(" · ")
    .slice(0, 80);
  const n = (item.nutriments ?? {}) as Record<string, unknown>;
  // Liquid labels cannot be converted into weight-based values without density.
  const liquid =
    /\b(?:ml|cl|l)\b/i.test(
      [item.serving_quantity_unit, item.product_quantity_unit].join(" "),
    ) ||
    /\d\s*(?:ml|cl|l)\b/i.test(
      [item.quantity, item.serving_size, item.nutrition_data_per].join(" "),
    );
  if (liquid) return { name, code, off: true, liquid: true };
  // Some labels give the mass only in the free-text serving size.
  const weights = [
    ...text(item.serving_size).matchAll(
      /(\d+(?:[.,]\d+)?)\s*(?:g|grams?|gramas?)\b/gi,
    ),
  ];
  const grams =
    numeric(item.serving_quantity, 10000) ||
    (weights.length === 1
      ? numeric(weights[0][1].replace(",", "."), 10000)
      : undefined);
  const serving =
    grams &&
    grams >= 0.1 &&
    (item.serving_quantity_unit === "g" || weights.length > 0)
      ? grams
      : undefined;
  const nutrient = (key: string, max = 100) => {
    const value = numeric(n[key + "_100g"], max);
    if (value !== undefined) return value;
    const per = numeric(n[key + "_serving"], max * 100);
    if (!serving || per === undefined) return undefined;
    return numeric(Math.round((per * 10000) / serving) / 100, max);
  };
  const kj = nutrient("energy-kj", 4000);
  const kcal =
    nutrient("energy-kcal", 1000) ??
    (kj === undefined ? undefined : Math.round(kj / 4.184));
  return {
    name,
    code,
    off: true,
    serving,
    kcal,
    protein: nutrient("proteins"),
    fat: nutrient("fat"),
    carbs: nutrient("carbohydrates"),
  };
}
