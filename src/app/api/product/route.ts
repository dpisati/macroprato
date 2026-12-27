import { validCode, readProduct } from "../../../barcode";
const fields =
  "code,product_name,product_name_en,product_name_pt,brands,nutriments,quantity,serving_size,serving_quantity,serving_quantity_unit,product_quantity_unit,nutrition_data_per";
const answer = (status: number, body: unknown = null) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const requests: number[] = [];
export async function POST(request: Request) {
  if (
    request.headers.get("content-type") !== "application/json" ||
    Number(request.headers.get("content-length")) > 100
  )
    return answer(400);
  const code = (await request.json().catch(() => null))?.code;
  if (typeof code !== "string" || !validCode(code)) return answer(400);
  const now = Date.now();
  while (requests.length && requests[0] < now - 60000) requests.shift();
  if (requests.length >= 15) return answer(429);
  requests.push(now);
  try {
    const result = await fetch(
      "https://world.openfoodfacts.org/api/v2/product/" +
        code +
        ".json?fields=" +
        fields,
      {
        headers: { "User-Agent": "MealMate/1.2.1 (https://meal.pisati.dev)" },
        signal: AbortSignal.timeout(8000),
        cache: "no-store",
        redirect: "error",
      },
    );
    if (!result.ok)
      return answer([404, 429].includes(result.status) ? result.status : 502);
    const payload = await result.json();
    const product = readProduct(code, payload?.product);
    return product ? answer(200, product) : answer(404);
  } catch {
    return answer(503);
  }
}
