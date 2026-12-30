import { useState, useEffect } from "react";
import {
  ArrowLeft,
  Check,
  Pause,
  Play,
  Sparkles,
  Minus,
  Plus,
} from "lucide-react";
import { previous, type Active } from "./services/storage";
import type { Props } from "./main";
import { ask, vibrate } from "./services/telegram";
import type { Result } from "./services/contracts";
import { Demo } from "./More";
type Timer = NonNullable<Active["rest"]>;
const elapsed = (t: Timer) =>
  t.elapsed + (t.since === null ? 0 : Math.max(0, Date.now() - t.since));
const format = (s: number) =>
  [
    ...(s >= 3600 ? [Math.floor(s / 3600)] : []),
    Math.floor(s / 60) % 60,
    s % 60,
  ]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
function Field({
  value,
  step,
  change,
  label,
}: {
  value: number;
  step: number;
  change: (v: number) => void;
  label: string;
}) {
  const [raw, set] = useState<string | null>(null);
  function commit(n: number) {
    if (Number.isFinite(n))
      change(
        Math.max(
          step === 1 ? 1 : 0,
          Math.min(
            step === 1 ? 999 : 2000,
            step === 1 ? Math.round(n) : Math.round(n * 100) / 100,
          ),
        ),
      );
  }
  return (
    <div className="step">
      <button
        aria-label={"Уменьшить " + label}
        onClick={() => commit(value - step)}
      >
        <Minus />
      </button>
      <input
        aria-label={label}
        inputMode={step === 1 ? "numeric" : "decimal"}
        value={raw ?? value}
        onFocus={(e) => e.target.select()}
        onClick={(e) => {
          if (raw === null) e.currentTarget.select();
        }}
        enterKeyHint="done"
        onChange={(e) => set(e.target.value)}
        onBlur={() => {
          if (raw) commit(Number(raw.replace(",", ".")));
          set(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
      />
      <button
        aria-label={"Увеличить " + label}
        onClick={() => commit(value + step)}
      >
        <Plus />
      </button>
    </div>
  );
}
export function Workout({ data, save, back }: Props & { back: () => void }) {
  const a = data.active!,
    r = a.rest;
  const [, tick] = useState(0),
    [busy, setBusy] = useState(false),
    [option, show] = useState<
      (Result<"replace_exercise"> & { index: number }) | null
    >(null);
  function update(p: Partial<Active>) {
    save({ active: { ...a, ...p } });
  }
  useEffect(() => {
    const id = setInterval(() => tick((t) => t + 1), 250);
    return () => clearInterval(id);
  }, []);
  const remaining = r
    ? Math.max(0, r.elapsed - (r.since ? Date.now() - r.since : 0))
    : 0;
  const secs = Math.floor(elapsed(a) / 1000);
  function finish() {
    const moves = a.moves
      .map((m) => ({ ...m, rows: m.rows.filter((row) => row.done) }))
      .filter((m) => m.rows.length);
    if (
      !confirm(
        moves.length
          ? "Сохранить выполненные подходы и завершить тренировку?"
          : "Нет выполненных подходов. Выйти без сохранения?",
      )
    )
      return;
    if (moves.length)
      save({
        active: null,
        next: (data.next + 1) % Math.max(1, data.programs.length),
        history: [
          ...data.history,
          { name: a.name, day: a.day, elapsed: elapsed(a), moves },
        ],
      });
    else save({ active: null });
    back();
  }
  return (
    <div className="pb-16">
      <div className="sticky top-0 z-10 bg-[#0b0b0d] pb-3">
        <div className="between">
          <button aria-label="Назад" onClick={back}>
            <ArrowLeft />
          </button>
          <b>{a.name}</b>
          <button className="accent" onClick={finish}>
            Завершить
          </button>
        </div>
        <div className="timer">
          {secs < 3600 ? "00:" : ""}
          {format(secs)}
          <button
            className="circle on"
            aria-label="Пауза или старт"
            onClick={() =>
              update({
                elapsed: elapsed(a),
                since: a.since ? null : Date.now(),
              })
            }
          >
            {a.since ? <Pause /> : <Play />}
          </button>
        </div>
      </div>
      {a.moves.map((m, i) => {
        const prev = previous(data, m.name);
        return (
          <section key={i} className="exercise">
            <div className="between gap-1">
              <h3>{m.name}</h3>
              <button
                className="spark"
                disabled={busy || m.rows.some((row) => row.done)}
                onClick={async () => {
                  setBusy(true);
                  show(null);
                  try {
                    show({
                      ...(await ask("replace_exercise", {
                        name: m.name,
                        muscle: m.muscle,
                      })),
                      index: i,
                    });
                  } catch (e) {
                    alert((e as Error).message);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <Sparkles size={15} />
                ИИ-замена
              </button>
            </div>
            <p>
              {m.muscle} · {m.sets} × {m.reps}
            </p>
            {option?.index === i && (
              <div className="my-3">
                {option.demo && <Demo />}
                <b>{option.name}</b>
                <p>{option.reason}</p>
                <div className="flex gap-2">
                  <button className="secondary" onClick={() => show(null)}>
                    Отмена
                  </button>
                  <button
                    disabled={m.rows.some((row) => row.done)}
                    className="primary"
                    onClick={() => {
                      const moves = structuredClone(a.moves);
                      moves[i].name = option.name;
                      moves[i].rows.forEach((row) => (row.kg = 0));
                      update({ moves });
                      show(null);
                    }}
                  >
                    Заменить
                  </button>
                </div>
              </div>
            )}
            {m.rows.map((row, j) => {
              const old = prev?.[j];
              function patch(values: Partial<typeof row>, rest = a.rest) {
                const moves = structuredClone(a.moves);
                Object.assign(moves[i].rows[j], values);
                update({ moves, rest });
              }
              return (
                <div key={j} className={"row " + (row.done ? "done" : "")}>
                  <small>
                    Подход {j + 1}　·　Прошлый:{" "}
                    {old ? old.kg + " × " + old.reps : "—"}
                  </small>
                  <div className="fields">
                    <label>
                      Вес, кг
                      <Field
                        label="вес"
                        value={row.kg}
                        step={2.5}
                        change={(kg) => patch({ kg })}
                      />
                    </label>
                    <label>
                      Повторы
                      <Field
                        label="повторы"
                        value={row.reps}
                        step={1}
                        change={(reps) => patch({ reps })}
                      />
                    </label>
                    <button
                      aria-label="Отметить подход"
                      aria-pressed={row.done}
                      className={"circle " + (row.done ? "on" : "")}
                      onClick={() => {
                        vibrate();
                        patch(
                          { done: !row.done },
                          row.done
                            ? null
                            : { elapsed: 90000, since: Date.now() },
                        );
                      }}
                    >
                      <Check />
                    </button>
                  </div>
                </div>
              );
            })}
          </section>
        );
      })}
      {r && (
        <section className="rest">
          <div className="between">
            <b>Отдых</b>
            <button onClick={() => update({ rest: null })}>Пропустить</button>
          </div>
          <div className="between">
            <h2>{format(Math.ceil(remaining / 1000))}</h2>
            {[-15, 15].map((n) => (
              <button
                key={n}
                onClick={() =>
                  update({
                    rest: {
                      elapsed: Math.max(0, remaining + n * 1000),
                      since:
                        r.since || remaining + n * 1000 <= 0
                          ? Date.now()
                          : null,
                    },
                  })
                }
              >
                {n > 0 ? "+" : ""}
                {n}с
              </button>
            ))}
            <button
              aria-label="Пауза отдыха"
              className="circle on"
              onClick={() =>
                update({
                  rest: {
                    elapsed: remaining,
                    since: r.since ? null : Date.now(),
                  },
                })
              }
            >
              {r.since ? <Pause /> : <Play />}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
