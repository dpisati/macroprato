import { validProduct, type Product } from "./custom.ts";
import { validCode } from "./barcode.ts";

export function fromCatalog(
  code: string,
  catalog: Record<string, unknown>,
): Product | undefined {
  if (!validCode(code)) return;
  const row = catalog[code.padStart(14, "0")];
  if (!Array.isArray(row) || row.length !== 6) return;
  const [name, kcal, protein, fat, carbs, serving] = row;
  const product = {
    code,
    name,
    kcal,
    protein,
    fat,
    carbs,
    serving: serving ?? undefined,
    off: true,
  };
  if (validProduct(product)) return product;
}
let index: Promise<Record<string, unknown>> | undefined;
export async function catalogProduct(code: string) {
  try {
    index ??= fetch("/products.json", {
      signal: AbortSignal.timeout(3500),
    }).then(async (res) => {
      if (!res.ok) throw Error();
      return (await res.json()).codes;
    });
    return fromCatalog(code, await index);
  } catch {
    index = undefined;
    return undefined;
  }
}
