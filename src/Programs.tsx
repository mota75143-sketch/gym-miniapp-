import { Anatomy } from "./Anatomy";
import { Analysis } from "./Analysis";
import { Switch } from "./More";
import { groups } from "./services/storage";
import { useState } from "react";
import { Pencil, Plus, Trash2, ArrowLeft, Play } from "lucide-react";
import { program, library, begin, type Program } from "./services/storage";
import type { Props } from "./main";

export function Programs({ data, save }: Props) {
  const [mode, tab] = useState(0);
  const [draft, set] = useState<Program>();
  const list = data.programs;
  function edit(p?: Program) {
    set(p);
    document.querySelector("main")?.scrollTo(0, 0);
    window.scrollTo(0, 0);
  }
  const choices = Array.from(
    new Map(
      [...library, ...list.flatMap((p) => p.moves)].map((m) => [m.name, m]),
    ).values(),
  );
  if (!draft)
    return (
      <>
        <h1>Тренировки</h1>
        <Switch
          labels={["Мои программы", "ИИ-анализ"]}
          value={mode}
          set={tab}
        />
        {mode ? (
          <Analysis data={data} />
        ) : (
          <>
            <button
              className="primary my-5"
              onClick={() =>
                edit({
                  id: crypto.randomUUID(),
                  name: "",
                  group: "Всё тело",
                  moves: [],
                })
              }
            >
              <Plus />
              Добавить тренировку
            </button>
            <div className="eyebrow">Мои программы · {list.length}</div>
            {list.map((p, i) => (
              <section key={p.id} className="programCard">
                <div className="programHeading">
                  <div>
                    <div className="eyebrow">{p.group}</div>
                    <h2>{p.name}</h2>
                    <small>{p.moves.length} упр.</small>
                  </div>
                  <Anatomy group={p.group} />
                </div>
                <div className="moves">
                  {p.moves.map((m, j) => (
                    <div key={j}>
                      <small>{String(j + 1).padStart(2, "0")}</small>
                      {m.name}
                      <b>
                        {m.sets} × {m.reps}
                      </b>
                    </div>
                  ))}
                </div>
                <div className="actions">
                  <button
                    className="primary"
                    onClick={() => {
                      save({ next: i, active: begin({ ...data, next: i }) });
                      document.querySelector("main")?.scrollTo(0, 0);
                      window.scrollTo(0, 0);
                    }}
                  >
                    <Play size={15} />
                    Начать сейчас
                  </button>
                  <button
                    className="secondary"
                    onClick={() => edit(structuredClone(p))}
                  >
                    <Pencil size={14} />
                    Редактировать
                  </button>
                </div>
              </section>
            ))}
          </>
        )}
      </>
    );
  const exists = list.some((p) => p.id === draft.id);
  const refresh = () => set({ ...draft });
  return (
    <form
      className="programEdit"
      onSubmit={(e) => {
        e.preventDefault();
        const parsed = program.safeParse(draft);
        if (!parsed.success)
          return alert("Добавьте упражнение и проверьте все поля.");
        const p = parsed.data;
        if (
          list.some(
            (v) =>
              v.id !== p.id && v.name.toLowerCase() === p.name.toLowerCase(),
          )
        )
          return alert("Это название уже занято.");
        save({
          programs: exists
            ? list.map((v) => (v.id === p.id ? p : v))
            : [...list, p],
        });
        edit();
      }}
    >
      <button type="button" onClick={() => edit()}>
        <ArrowLeft /> Тренировки
      </button>
      <h2>{exists ? "Редактирование" : "Новая программа"}</h2>
      <label>
        Название программы
        <input
          required
          maxLength={100}
          value={draft.name}
          onChange={(e) => set({ ...draft, name: e.target.value })}
        />
      </label>
      <fieldset className="my-5">
        <legend>Группа мышц</legend>
        <div className="muscles">
          {groups.map((g) => (
            <button
              type="button"
              key={g}
              aria-pressed={g === draft.group}
              onClick={() => set({ ...draft, group: g })}
            >
              <Anatomy group={g} />
              {g}
            </button>
          ))}
        </div>
      </fieldset>
      {draft.moves.map((m, i) => (
        <section className="editor" key={i}>
          <div className="between">
            <b>Упражнение {i + 1}</b>
            <button
              type="button"
              aria-label="Удалить упражнение"
              onClick={() => {
                draft.moves.splice(i, 1);
                refresh();
              }}
            >
              <Trash2 size={17} />
            </button>
          </div>
          <input
            placeholder="Название"
            required
            maxLength={100}
            value={m.name}
            onChange={(e) => {
              m.name = e.target.value;
              refresh();
            }}
          />
          <input
            placeholder="Группа мышц"
            required
            maxLength={100}
            value={m.muscle}
            onChange={(e) => {
              m.muscle = e.target.value;
              refresh();
            }}
          />
          <div className="grid grid-cols-2 gap-3">
            {(["sets", "reps"] as const).map((k) => (
              <label key={k}>
                {k === "sets" ? "Подходы" : "Повторения"}
                <input
                  required
                  inputMode="numeric"
                  type="number"
                  min={1}
                  max={k === "sets" ? 12 : 999}
                  value={m[k] || ""}
                  onChange={(e) => {
                    m[k] = +e.target.value;
                    refresh();
                  }}
                />
              </label>
            ))}
          </div>
        </section>
      ))}
      <label>
        Выбрать упражнение
        <select
          disabled={draft.moves.length >= 40}
          value=""
          onChange={(e) => {
            draft.moves.push({ ...choices[+e.target.value] });
            refresh();
          }}
        >
          <option disabled value="">
            Из библиотеки…
          </option>
          {choices.map((m, i) => (
            <option value={i} key={i}>
              {m.name}
            </option>
          ))}
        </select>
      </label>
      <button
        disabled={draft.moves.length >= 40}
        type="button"
        className="secondary my-4"
        onClick={() => {
          draft.moves.push({ name: "", muscle: "", sets: 3, reps: 10 });
          refresh();
        }}
      >
        <Plus />
        Добавить упражнение
      </button>
      <button className="primary">Сохранить программу</button>
      {exists && (
        <button
          type="button"
          className="remove mt-5"
          onClick={() => {
            if (
              confirm(
                "Удалить программу и её назначения из календаря? История сохранится.",
              )
            ) {
              save({
                next: 0,
                programs: list.filter((p) => p.id !== draft.id),
                plannedWorkouts: Object.fromEntries(
                  Object.entries(data.plannedWorkouts).filter(
                    ([, id]) => id !== draft.id,
                  ),
                ),
              });
              edit();
            }
          }}
        >
          <Trash2 size={16} />
          Удалить программу
        </button>
      )}
    </form>
  );
}
