import { useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Sparkles,
  X,
  Coffee,
  Flame,
  Sun,
  Moon,
  Apple,
} from "lucide-react";
import type { Props } from "./main";
import {
  athlete,
  meals,
  product,
  dayKey,
  shiftDay,
  type Data,
  type Macros,
} from "./services/storage";
import { ask } from "./services/telegram";
import type { Result } from "./services/contracts";
import { FoodLookup } from "./FoodLookup";
import { Demo, Switch } from "./More";
type Item = Data["food"][number];
type Portion = Result<"calculate_nutrition">["items"][number];
function total(items: Macros[]) {
  return items.reduce(
    (a, b) => ({
      kcal: a.kcal + b.kcal,
      protein: a.protein + b.protein,
      fat: a.fat + b.fat,
      carbs: a.carbs + b.carbs,
    }),
    { kcal: 0, protein: 0, fat: 0, carbs: 0 },
  );
}
function targets(data: Data) {
  const { height, weight, age, sex, goal } = athlete(data);
  if (!height || !weight || !age || !sex || age < 19 || age > 78) return;
  const maintenance =
    (10 * weight + 6.25 * height - 5 * age + (sex === "М" ? 5 : -161)) * 1.5;
  if (maintenance <= 0) return;
  const kcal = Math.round(
    maintenance * (goal === "Набор массы" ? 1.05 : goal === "Сушка" ? 0.85 : 1),
  );
  const protein = Math.round(
    Math.min(
      (kcal * 0.25) / 4,
      weight * (goal === "Сушка" ? 2 : goal === "Поддержание" ? 1.3 : 1.6),
    ),
  );
  const fat = Math.round((kcal * 0.3) / 9);
  return {
    kcal,
    protein,
    fat,
    carbs: Math.round((kcal - protein * 4 - fat * 9) / 4),
  };
}
const labels = {
  kcal: "Ккал",
  protein: "Белки",
  fat: "Жиры",
  carbs: "Углеводы",
};
const keys = Object.keys(labels) as (keyof Macros)[];
function line(i: Macros) {
  return [i.protein, i.fat, i.carbs]
    .map((n, k) => ["Б", "Ж", "У"][k] + " " + +n.toFixed(1))
    .join("  ·  ");
}
function Entry({
  item,
  remove,
}: {
  item: Partial<Portion> & Macros;
  remove: () => void;
}) {
  return (
    <div className="foodRow">
      <div>
        <b>{item.text}</b>
        <small>
          {item.grams ? item.grams + " г · " : ""}
          {line(item)}
        </small>
      </div>
      <span>{Math.round(item.kcal)} ккал</span>
      <button aria-label="Удалить запись" onClick={remove}>
        <Trash2 size={16} />
      </button>
    </div>
  );
}
function Add({
  data,
  save,
  meal,
  day,
  close,
}: Props & { meal: Item["meal"]; day: string; close: () => void }) {
  const [mode, set] = useState(0),
    [text, edit] = useState(""),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [result, show] = useState<Result<"calculate_nutrition">>(),
    [preset, pick] = useState(-1);
  const recent = Array.from(
    new Map(data.food.filter((i) => i.grams).map((i) => [i.text, i])).values(),
  )
    .reverse()
    .slice(0, 15);
  const fields = { grams: "Вес (г)", ...labels };
  function add(items: Portion[]) {
    save({ food: [...data.food, ...items.map((i) => ({ ...i, meal, day }))] });
    close();
  }
  return (
    <div className="shade sheet" onClick={close}>
      <section
        role="dialog"
        aria-label={meal}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="between">
          <h2>{meal}</h2>
          <button aria-label="Закрыть" onClick={close}>
            <X />
          </button>
        </div>
        <Switch
          labels={["Поиск", "Сканер", "Через ИИ", "Вручную"]}
          value={mode}
          set={(i) => {
            set(i);
            fail("");
          }}
        />
        {mode < 2 ? (
          <FoodLookup
            key={mode}
            scanner={mode === 1}
            add={(item) => add([item])}
          />
        ) : mode === 2 ? (
          <>
            <textarea
              maxLength={800}
              placeholder="200 г куриной грудки, гречка и салат с маслом"
              disabled={busy}
              value={text}
              onChange={(e) => {
                edit(e.target.value);
                show(undefined);
              }}
            />
            <button
              className="primary"
              disabled={busy || !text.trim()}
              onClick={async () => {
                wait(true);
                fail("");
                try {
                  show(await ask("calculate_nutrition", { text }));
                } catch (e) {
                  fail((e as Error).message);
                } finally {
                  wait(false);
                }
              }}
            >
              <Sparkles size={18} />
              {busy ? "Распознаём…" : "Рассчитать КБЖУ"}
            </button>
            {result && (
              <>
                {result.demo && <Demo />}
                {result.items.map((item, j) => (
                  <Entry
                    key={j}
                    item={item}
                    remove={() =>
                      show({
                        ...result,
                        items: result.items.filter((_, k) => j !== k),
                      })
                    }
                  />
                ))}
                {result.items.length ? (
                  <button
                    className="primary mt-3"
                    onClick={() =>
                      add(
                        result.items.map((i) => ({
                          ...i,
                          text: result.demo ? "Демо · " + i.text : i.text,
                        })),
                      )
                    }
                  >
                    Сохранить · {Math.round(total(result.items).kcal)} ккал
                  </button>
                ) : (
                  <p>Нет продуктов для добавления.</p>
                )}
              </>
            )}
          </>
        ) : (
          <>
            {!!recent.length && (
              <label className="block mt-4">
                Недавние продукты
                <select value={preset} onChange={(e) => pick(+e.target.value)}>
                  <option value={-1}>Новый продукт</option>
                  {recent.map((prod, i) => (
                    <option key={i} value={i}>
                      {prod.text} · {prod.grams} г
                    </option>
                  ))}
                </select>
              </label>
            )}
            <form
              key={preset}
              className="manual"
              onSubmit={(e) => {
                e.preventDefault();
                const fields = new FormData(e.currentTarget);
                const parsed = product.safeParse(
                  Object.fromEntries(
                    [...fields].map(([k, v]) => [
                      k,
                      k === "text" ? v : Number(String(v).replace(",", ".")),
                    ]),
                  ),
                );
                if (!parsed.success)
                  return fail("Проверьте название, вес и значения КБЖУ.");
                add([parsed.data]);
              }}
            >
              <label>
                Название блюда
                <input
                  required
                  name="text"
                  maxLength={800}
                  defaultValue={recent[preset]?.text}
                />
              </label>
              <p>КБЖУ за всю порцию</p>
              <div className="formGrid">
                {(Object.keys(fields) as (keyof typeof fields)[]).map((k) => (
                  <label key={k}>
                    {fields[k]}
                    <input
                      name={k}
                      inputMode="decimal"
                      required
                      defaultValue={recent[preset]?.[k]}
                      onChange={(e) => {
                        if (k !== "grams" || !recent[preset]) return;
                        const factor =
                          Number(e.target.value.replace(",", ".")) /
                          recent[preset].grams!;
                        if (factor > 0)
                          for (const key of keys)
                            (
                              e.target.form!.elements.namedItem(
                                key,
                              ) as HTMLInputElement
                            ).value = String(
                              +(factor * recent[preset][key]).toFixed(1),
                            );
                      }}
                    />
                  </label>
                ))}
              </div>
              <button className="primary mt-4">Сохранить</button>
            </form>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </section>
    </div>
  );
}
export function Diary({ data, save }: Props) {
  const [expanded, expand] = useState<string[]>([]),
    [date, select] = useState(""),
    [meal, open] = useState<Item["meal"]>();
  const day = date || dayKey(),
    entries = data.food.filter((i) => i.day === day),
    sum = total(entries),
    goal = targets(data);
  return (
    <>
      <h1>Питание</h1>
      <div className="between dayNav">
        <button
          aria-label="Предыдущий день"
          onClick={() => select(shiftDay(day, -1))}
        >
          <ChevronLeft />
        </button>
        <button onClick={() => select("")}>
          {day === dayKey()
            ? "Сегодня"
            : new Date(day + "T12:00").toLocaleDateString("ru", {
                dateStyle: "long",
              })}
        </button>
        <button
          aria-label="Следующий день"
          onClick={() => select(shiftDay(day, 1))}
        >
          <ChevronRight />
        </button>
      </div>
      <section className="nutrition">
        <div className="between energy">
          <div>
            <div className="eyebrow">За день</div>
            <strong>{Math.round(sum.kcal).toLocaleString("ru")}</strong>{" "}
            <small>{goal ? "/ " + goal.kcal + " " : ""}ккал</small>
          </div>
          {goal ? (
            <div className="energyRing">
              <svg viewBox="0 0 72 72">
                <circle
                  cx="36"
                  cy="36"
                  r="31"
                  stroke="#33353a"
                  fill="none"
                  strokeWidth="5"
                />
                <circle
                  cx="36"
                  cy="36"
                  r="31"
                  stroke="var(--lime)"
                  fill="none"
                  strokeWidth="5"
                  pathLength="100"
                  strokeDasharray={
                    Math.min(100, (sum.kcal * 100) / goal.kcal) + " 100"
                  }
                  strokeLinecap="round"
                  transform="rotate(-90 36 36)"
                />
              </svg>
              <Flame className="accent" size={23} />
            </div>
          ) : (
            <Flame className="accent" size={27} />
          )}
        </div>
        <div className="macroLine">
          {keys.slice(1).map((k) => (
            <div key={k}>
              <small>{labels[k]}</small>
              <div>
                <b>{+sum[k].toFixed(1)}</b>
                <small>{goal ? " / " + goal[k] : ""} г</small>
              </div>
              {goal && (
                <div className="track">
                  <div
                    style={{
                      width: Math.min(100, (sum[k] * 100) / goal[k]) + "%",
                    }}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
        {goal && <p>Ориентир для умеренной активности</p>}
      </section>
      <div className="mealTitle">
        <h3>Приёмы пищи</h3>
        <small>{entries.length} прод.</small>
      </div>
      {meals.map((name, i) => {
        const rows = entries.filter((v) => v.meal === name),
          Icon = [Coffee, Sun, Moon, Apple][i],
          totals = total(rows);
        return (
          <section key={name} className="meal">
            <div className="between gap-2">
              <button
                className="mealToggle"
                aria-expanded={expanded.includes(name)}
                onClick={() =>
                  expand(
                    expanded.includes(name)
                      ? expanded.filter((x) => x !== name)
                      : [...expanded, name],
                  )
                }
              >
                <span className="mealIcon">
                  <Icon size={19} />
                </span>
                <span className="mealInfo">
                  <b>
                    {name}
                    {expanded.includes(name) ? (
                      <ChevronDown size={14} />
                    ) : (
                      <ChevronRight size={14} />
                    )}
                  </b>
                  <small>
                    {rows.length
                      ? rows.length + " прод. · " + line(totals)
                      : "Нет записей"}
                  </small>
                </span>
                <span className="mealKcal">
                  {Math.round(totals.kcal)} <small>ккал</small>
                </span>
              </button>
              <button
                aria-label="Добавить"
                className="addFood"
                onClick={() => {
                  open(name);
                  if (!expanded.includes(name)) expand([...expanded, name]);
                }}
              >
                <Plus size={20} />
              </button>
            </div>
            {expanded.includes(name) &&
              rows.map((item, j) => (
                <Entry
                  key={j}
                  item={item}
                  remove={() =>
                    save({ food: data.food.filter((f) => f !== item) })
                  }
                />
              ))}
          </section>
        );
      })}
      {meal && (
        <Add
          data={data}
          save={save}
          day={day}
          meal={meal}
          close={() => open(undefined)}
        />
      )}
    </>
  );
}
