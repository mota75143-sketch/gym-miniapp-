import { useState } from "react";
import { Activity, Plus, X, Trash2 } from "lucide-react";
import type { Props } from "./main";
import { dayKey, recordWeight } from "./services/storage";
import {
  inBodySchema,
  metrics,
  metricKeys,
  parseInBody,
  type Measurement,
} from "./services/inbody";
export function InBody({ data, save }: Props) {
  const [editing, change] = useState(false);
  const [draft, set] = useState<Partial<Record<keyof Measurement, string>>>(),
    [text, edit] = useState(""),
    [note, tell] = useState("");
  function start(m?: Measurement) {
    change(!!m);
    set(
      m
        ? Object.fromEntries(
            Object.entries(m)
              .filter(([, v]) => v !== undefined)
              .map(([k, v]) => [k, String(v)]),
          )
        : { day: dayKey() },
    );
    edit("");
    tell("");
  }
  const rows = data.inBody;
  const [all, showAll] = useState(false);
  return (
    <section className="inBody">
      <div className="between">
        <h3 className="flex gap-2">
          <Activity className="accent" size={20} />
          InBody
        </h3>
        <button className="spark" onClick={() => start()}>
          <Plus size={16} />
          Добавить
        </button>
      </div>
      {rows.length === 0 ? (
        <p>Вставьте текст отчёта или внесите замеры вручную.</p>
      ) : (
        (all ? rows : rows.slice(0, 1)).map((m) => (
          <details key={m.day}>
            <summary>
              {m.day.split("-").reverse().join(".")}{" "}
              {m.weight && " · " + m.weight + " кг"}
            </summary>
            {metricKeys.map(
              (k) =>
                m[k] !== undefined && (
                  <p className="between" key={k}>
                    {metrics[k][0]}
                    <b>
                      {m[k]} {metrics[k][1]}
                    </b>
                  </p>
                ),
            )}
            <div className="between mt-2">
              <button className="accent text-sm" onClick={() => start(m)}>
                Изменить
              </button>
              <button
                aria-label="Удалить InBody"
                onClick={() => {
                  if (
                    confirm(
                      "Удалить отчёт InBody? Запись веса сохранится отдельно.",
                    )
                  )
                    save({ inBody: rows.filter((r) => r !== m) });
                }}
              >
                <Trash2 size={16} />
              </button>
            </div>
          </details>
        ))
      )}
      {rows.length > 1 && (
        <button className="accent text-sm mt-2" onClick={() => showAll(!all)}>
          {all ? "Свернуть" : "Все отчёты · " + rows.length}
        </button>
      )}
      {draft && (
        <div className="shade sheet" onClick={() => set(undefined)}>
          <section
            role="dialog"
            aria-label="Замеры InBody"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="between">
              <h2>Замеры InBody</h2>
              <button aria-label="Закрыть" onClick={() => set(undefined)}>
                <X />
              </button>
            </div>
            <p>
              Вставьте текст по одной строке на показатель. Проверьте значения
              перед сохранением.
            </p>
            <textarea
              maxLength={15000}
              aria-label="Текст отчёта"
              placeholder={
                "Вес (кг): …\nСкелетные мышцы (кг): …\nДоля жира (%): …"
              }
              value={text}
              onChange={(e) => edit(e.target.value)}
            />
            <button
              className="secondary mb-4"
              disabled={!text.trim()}
              onClick={() => {
                const fields = parseInBody(text);
                set({ ...draft, ...fields });
                tell(
                  Object.keys(fields).length
                    ? "Распознано показателей — " + Object.keys(fields).length
                    : "Не удалось распознать строки. Заполните поля вручную.",
                );
              }}
            >
              Заполнить из текста
            </button>
            {note && <p role="status">{note}</p>}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = inBodySchema.safeParse(
                  Object.fromEntries(
                    Object.entries(draft)
                      .filter(([, v]) => v?.trim())
                      .map(([k, v]) => [
                        k,
                        k === "day" ? v : Number(v!.replace(",", ".")),
                      ]),
                  ),
                );
                if (!parsed.success) {
                  tell("Укажите дату и хотя бы один корректный показатель.");
                  return;
                }
                const m = parsed.data;
                if (
                  rows.some((r) => r.day === m.day) &&
                  !confirm("Заменить отчёт InBody за выбранную дату?")
                )
                  return;
                if (
                  m.weight &&
                  data.weights.some(
                    (w) => w.day === m.day && w.value !== m.weight,
                  ) &&
                  !confirm("Обновить вес на графике за эту дату?")
                )
                  return;
                save({
                  inBody: [m, ...rows.filter((r) => r.day !== m.day)].sort(
                    (a, b) => b.day.localeCompare(a.day),
                  ),
                  ...(m.weight
                    ? { weights: recordWeight(data, m.weight, m.day) }
                    : {}),
                });
                set(undefined);
              }}
            >
              <label>
                Дата измерения
                <input
                  type="date"
                  disabled={editing}
                  required
                  max={dayKey()}
                  value={draft.day}
                  onChange={(e) => set({ ...draft, day: e.target.value })}
                />
              </label>
              <div className="formGrid">
                {metricKeys.map((k) => (
                  <label key={k}>
                    {metrics[k][0]}, {metrics[k][1]}
                    <input
                      inputMode="decimal"
                      placeholder="—"
                      value={draft[k] ?? ""}
                      onChange={(e) => set({ ...draft, [k]: e.target.value })}
                    />
                  </label>
                ))}
              </div>
              <p>
                Вес добавится на график. Остальные показатели остаются в профиле
                и не отправляются в ИИ.
              </p>
              <button className="primary mt-3">Сохранить замеры</button>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}
