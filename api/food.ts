import type { IncomingMessage, ServerResponse } from "node:http";
import { product } from "../src/services/storage.js";

function nutrient(value: unknown) {
  if (typeof value === "number" || (typeof value === "string" && value.trim()))
    return Number(value);
  return NaN;
}
export function normalizeFood(row: any) {
  const name = [row?.product_name_ru, row?.product_name, row?.generic_name]
    .find((v) => typeof v === "string" && v.trim())
    ?.trim();
  if (!name) return;
  const brand = typeof row.brands === "string" ? row.brands.trim() : "";
  const n = row.nutriments || {};
  const kcal = nutrient(n["energy-kcal_100g"]);
  return product.safeParse({
    text:
      brand && !name.toLowerCase().includes(brand.toLowerCase())
        ? name + " · " + brand
        : name,
    grams: 100,
    kcal: Number.isFinite(kcal)
      ? kcal
      : Math.round(nutrient(n["energy-kj_100g"] ?? n.energy_100g) / 4.184),
    protein: nutrient(n.proteins_100g),
    fat: nutrient(n.fat_100g),
    carbs: nutrient(n.carbohydrates_100g),
  }).data;
}
export default async function food(req: IncomingMessage, res: ServerResponse) {
  function send(code: number, result: unknown) {
    res.writeHead(code, {
      "Content-Type": "application/json;charset=utf-8",
      "Cache-Control":
        code === 200 ? "public, max-age=300, s-maxage=3600" : "no-store",
    });
    res.end(JSON.stringify(result));
  }
  if (req.method !== "GET") return send(405, { error: "Используйте GET" });
  const params = new URL(req.url || "/", "https://localhost").searchParams;
  const q = params.get("q")?.trim(),
    code = params.get("barcode");
  if (
    code !== null
      ? !/^\d{8,14}$/.test(code)
      : !q || q.length < 2 || q.length > 100
  )
    return send(400, { error: "Проверьте запрос" });
  const path = code
    ? "/api/v2/product/" + code + ".json?fields=product_name,brands,nutriments"
    : "/cgi/search.pl?search_terms=" +
      encodeURIComponent(q!) +
      "&search_simple=1&action=process&json=1&page_size=15&fields=product_name,brands,nutriments";
  try {
    const response = await fetch("https://world.openfoodfacts.org" + path, {
      headers: {
        "User-Agent":
          "GymMiniApp/1.0 (" +
          (process.env.OFF_CONTACT ||
            process.env.VERCEL_URL ||
            "local development") +
          ")",
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(20000),
    });
    if (response.status === 429)
      return send(429, {
        error: "Слишком много запросов. Попробуйте через минуту.",
      });
    if (response.status === 404 && code) return send(200, { items: [] });
    if (!response.ok) throw Error();
    const json = await response.json();
    const rows = code ? (json.product ? [json.product] : []) : json.products;
    const items = rows.slice(0, 15).map(normalizeFood).filter(Boolean);
    send(200, { items, incomplete: rows.length > 0 && !items.length });
  } catch {
    send(502, {
      error:
        "База временно недоступна. Попробуйте позже или введите данные вручную.",
    });
  }
}
