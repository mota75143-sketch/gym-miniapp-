import { inBodySchema } from "./inbody.js";
import { z } from "zod";
const label = z.string().trim().min(1).max(100);
const count = z.int().min(1).max(999);
const kg = z.number().min(0).max(2000);
const date = z.iso.date();
const move = z.object({
  name: label,
  muscle: label,
  sets: count.max(12),
  reps: count,
});
export const groups = [
  "Всё тело",
  "Грудь",
  "Спина",
  "Ноги",
  "Руки и плечи",
  "Пресс / Кор",
] as const;
export type Group = (typeof groups)[number];
export const program = z.object({
  id: label,
  group: z.enum(groups).default("Всё тело"),
  name: label,
  moves: z.array(move).min(1).max(40),
});
const exercise = move.extend({
  rows: z
    .array(z.object({ kg, reps: count, done: z.boolean() }))
    .min(1)
    .max(12),
});
const session = z.object({
  day: date,
  name: label,
  moves: z.array(exercise).min(1).max(40),
  elapsed: z.int().nonnegative(),
});
const timer = z.object({
  elapsed: z.int().nonnegative().max(2147483647),
  since: z.int().nullable(),
});
export const macros = z.object({
  kcal: z.number().min(0).max(50000),
  protein: kg,
  fat: kg,
  carbs: kg,
});
export type ProgramId = string;
export type Program = z.infer<typeof program>;
export const goals = ["Сушка", "Набор массы", "Поддержание", "Сила"] as const;
export const profileSchema = z.object({
  goal: z.enum(goals),
  age: z.int().positive().max(120).optional(),
  height: z.number().positive().max(280).optional(),
  sex: z.enum(["М", "Ж"]).optional(),
  target: kg.positive().optional(),
});
export const meals = ["Завтрак", "Обед", "Ужин", "Перекус"] as const;
export const product = macros.extend({
  text: z.string().trim().min(1).max(800),
  grams: z.number().positive().max(50000),
});
const schema = z.object({
  version: z.literal(1),
  frozenSince: date.optional(),
  inBody: z.array(inBodySchema).default([]),
  freezes: z.array(z.object({ start: date, end: date })).default([]),
  plannedWorkouts: z.record(date, label).default({}),
  programs: z.array(program),
  profile: profileSchema.default({ goal: "Поддержание" }),
  next: z.int().nonnegative(),
  history: z.array(session),
  weights: z.array(z.object({ day: date, value: kg.positive() })),
  food: z.array(
    product.extend({
      day: date,
      meal: z.enum(meals).default("Перекус"),
      grams: product.shape.grams.optional(),
    }),
  ),
  active: session
    .extend({ since: timer.shape.since, rest: timer.nullable() })
    .nullable(),
});
export type Data = z.infer<typeof schema>;
export type Active = NonNullable<Data["active"]>;
export type Move = z.infer<typeof move>;
export type Macros = z.infer<typeof macros>;
export const dayKey = (d = new Date()) =>
  new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const m = (name: string, muscle: string, reps = 10, sets = 3) => ({
  name,
  muscle,
  reps,
  sets,
});
const initial: Data = {
  version: 1,
  inBody: [],
  freezes: [],
  profile: { goal: "Поддержание" },
  next: 0,
  plannedWorkouts: {},
  history: [],
  weights: [],
  food: [],
  active: null,
  programs: [
    {
      group: "Всё тело",
      id: "full-body-a",
      name: "Full Body A",
      moves: [
        m("Приседания со штангой", "Ноги", 8),
        m("Жим штанги лёжа", "Грудь"),
        m("Тяга верхнего блока", "Спина"),
        m("Жим гантелей сидя", "Плечи", 12),
        m("Сгибания рук с гантелями", "Бицепс", 12, 2),
      ],
    },
    {
      group: "Всё тело",
      id: "full-body-b",
      name: "Full Body B",
      moves: [
        m("Румынская тяга", "Задняя поверхность бедра", 8),
        m("Жим гантелей лёжа", "Грудь"),
        m("Горизонтальная тяга", "Спина"),
        m("Выпады с гантелями", "Ноги"),
        m("Разгибания рук на блоке", "Трицепс", 12, 2),
      ],
    },
  ],
};
export function repository(user: string) {
  const key = "strength.v1." + user;
  const parse = (s: string) => {
    const json = JSON.parse(s);
    if (json.profile?.goal === "Рельеф") json.profile.goal = "Сушка";
    if (Array.isArray(json.programs))
      json.programs.forEach((p: Program, i: number) => {
        if (i < 2 && p.id === undefined) p.id = initial.programs[i].id;
      });
    const data = schema.parse(json);
    const ids = new Set(data.programs.map((p) => p.id));
    if (
      ids.size !== data.programs.length ||
      Object.values(data.plannedWorkouts).some((id) => !ids.has(id))
    )
      throw Error("Неверные программы");
    if (data.next >= ids.size) data.next = 0;
    return data;
  };
  return {
    load: () => parse(localStorage.getItem(key) ?? JSON.stringify(initial)),
    save: (data: Data) => localStorage.setItem(key, JSON.stringify(data)),
    parse,
    export(data: Data & { reports?: unknown }) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
      );
      a.download = "gym-" + dayKey() + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    },
  };
}
export function previous(data: Data, name: string) {
  return data.history
    .flatMap((s) => s.moves)
    .reverse()
    .find((m) => m.name === name)
    ?.rows.filter((r) => r.done);
}
export function begin(data: Data): Active {
  const p = data.programs[data.next];
  return {
    day: dayKey(),
    name: p.name,
    since: Date.now(),
    elapsed: 0,
    rest: null,
    moves: p.moves.map((m) => ({
      ...m,
      rows: Array.from({ length: m.sets }, (_, i) => ({
        kg: previous(data, m.name)?.[i]?.kg ?? 0,
        reps: m.reps,
        done: false,
      })),
    })),
  };
}
export const volume = (s: Data["history"][number]) =>
  s.moves.reduce(
    (sum, m) =>
      sum + m.rows.reduce((n, r) => n + (r.done ? r.kg * r.reps : 0), 0),
    0,
  );

export function shiftDay(day: string, offset: number) {
  const d = new Date(day + "T12:00");
  d.setDate(d.getDate() + offset);
  return dayKey(d);
}
export function everyOtherDay(
  plan: Data["plannedWorkouts"],
  start: string,
  days: 14 | 30,
  order: readonly [ProgramId, ProgramId],
) {
  const result = { ...plan };
  for (let n = 0; n < days; n++) {
    const day = shiftDay(start, n);
    if (n % 2) delete result[day];
    else result[day] = order[(n / 2) % 2];
  }
  return result;
}

export const library = initial.programs.flatMap((p) => p.moves);
export function athlete(data: Data) {
  return { ...data.profile, weight: data.weights.at(-1)?.value };
}
export function recordWeight(data: Data, value: number, day = dayKey()) {
  return [...data.weights.filter((w) => w.day !== day), { day, value }].sort(
    (a, b) => a.day.localeCompare(b.day),
  );
}

// Calendar days, independent of UTC offsets and daylight saving.
export function streak(
  data: Pick<Data, "history" | "freezes" | "frozenSince">,
  today = dayKey(),
) {
  const day = (d: string) => Date.parse(d) / 86400000;
  const intervals = data.freezes.map((f) => [day(f.start), day(f.end)]);
  if (data.frozenSince) intervals.push([day(data.frozenSince), day(today)]);
  intervals.sort((a, b) => a[0] - b[0]);
  const dates = data.history
    .map((s) => s.day)
    .filter((d) => d <= today)
    .sort()
    .reverse();
  let count = 0,
    until = day(today);
  for (const date of dates) {
    const start = day(date);
    let cursor = start,
      gap = 0;
    for (const [a, b] of intervals) {
      if (a >= until) break;
      if (b <= cursor || b <= a) continue;
      gap += Math.max(0, a - cursor);
      cursor = Math.min(b, until);
    }
    if (gap + until - cursor > 3) break;
    count++;
    until = start;
  }
  return count;
}
export function toggleFreeze(data: Data, today = dayKey()): Partial<Data> {
  if (!data.frozenSince) return { frozenSince: today };
  return {
    frozenSince: undefined,
    freezes:
      data.frozenSince < today
        ? [...data.freezes, { start: data.frozenSince, end: today }]
        : data.freezes,
  };
}
