import { z } from "zod";
const metric = z.number().nonnegative().max(2000).optional();
export const inBodySchema = z
  .object({
    day: z.iso.date(),
    weight: z.number().positive().max(2000).optional(),
    muscle: metric,
    fat: metric,
    percent: z.number().min(0).max(100).optional(),
    water: metric,
    bmi: metric,
    bmr: z.number().positive().max(20000).optional(),
    visceral: metric,
  })
  .refine((v) =>
    Object.entries(v).some(([k, n]) => k !== "day" && n !== undefined),
  );
export type Measurement = z.infer<typeof inBodySchema>;
type Key = Exclude<keyof Measurement, "day">;
export const metrics: Record<Key, [string, string, RegExp]> = {
  weight: ["Вес", "кг", /^(?:вес(?: тела)?|масса тела|(?:body )?weight)/i],
  muscle: [
    "Скелетные мышцы",
    "кг",
    /^(?:масса скелетн(?:ых|ой)[ -](?:мышц|мускулатуры)|скелетные мышцы|смм|мсм|smm|skeletal muscle mass)/i,
  ],
  percent: [
    "Доля жира",
    "%",
    /^(?:процент(?:ное содержание)? (?:жировой массы|жира)|доля жира|пжт|pbf|percent body fat|body fat percentage)/i,
  ],
  fat: [
    "Жировая масса",
    "кг",
    /^(?:масса жира|жировая масса|мжт|bfm|body fat mass)/i,
  ],
  water: [
    "Вода в теле",
    "л",
    /^(?:общ(?:ая|ее количество) вод[аы]|вода в теле|tbw|total body water)/i,
  ],
  bmi: [
    "Индекс массы тела",
    "кг/м²",
    /^(?:имт|индекс массы тела|bmi|body mass index)/i,
  ],
  bmr: [
    "Основной обмен",
    "ккал",
    /^(?:основной обмен|базальный метаболизм|basal metabolic rate|bmr)/i,
  ],
  visceral: [
    "Висцеральный жир",
    "уровень",
    /^(?:уровень висцерального жира|висцеральный жир|visceral fat level|vfl)/i,
  ],
};
export const metricKeys = Object.keys(metrics) as Key[];
export function parseInBody(source: string) {
  const values: Partial<Record<Key, string>> = {};
  for (const line of source.split(/[\r\n;]+/)) {
    const row = line.trim().replace(/\s+/g, " ");
    for (const key of metricKeys) {
      const match = row.match(metrics[key][2]);
      if (!match) continue;
      const value = row
        .slice(match[0].length)
        .match(
          /^(?:\s|[:=]|[([\uFF08][^\])）]*[\])）]|кг\/м²|kg\/m²|кг|ккал|%|kg|kcal|л|l)*(\d+(?:[.,]\d+)?)(?![\d.,]|\s*[-–])/i,
        );
      if (value) values[key] = value[1].replace(",", ".");
      break;
    }
  }
  return values;
}
