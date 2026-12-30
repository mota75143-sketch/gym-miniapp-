import { useState } from "react";
import { Check, ChevronRight, Repeat2, Trash2 } from "lucide-react";
import {
  everyOtherDay,
  shiftDay,
  type Data,
  type ProgramId,
} from "./services/storage";

export const dateLabel = (day: string) =>
  new Date(day + "T12:00").toLocaleDateString("ru", {
    day: "numeric",
    month: "long",
  });
type Plan = Data["plannedWorkouts"];
export function Schedule({
  data,
  selected,
  apply,
}: {
  data: Data;
  selected: string;
  apply: (plan: Plan, day: string) => void;
}) {
  const programIds = data.programs.map((p) => p.id);
  const plan = data.plannedWorkouts;
  const [start, setStart] = useState(selected);
  const [first, setFirst] = useState<ProgramId>(
    plan[selected] ?? programIds[data.next],
  );
  const [second, setSecond] = useState<ProgramId>(
    first === programIds[0] ? (programIds[1] ?? programIds[0]) : programIds[0],
  );
  function assign(id?: ProgramId) {
    const next = { ...plan };
    if (id) next[selected] = id;
    else delete next[selected];
    apply(next, selected);
  }
  function fill(days: 14 | 30) {
    const next = everyOtherDay(plan, start, days, [first, second]);
    const conflicts = Object.keys(plan).filter(
      (day) => plan[day] !== next[day],
    ).length;
    if (
      conflicts &&
      !confirm(
        "Изменятся или будут удалены назначения за " +
          conflicts +
          " дн. Выполненные тренировки сохранятся. Применить?",
      )
    )
      return;
    apply(next, start);
  }
  const options = data.programs.map((p, i) => (
    <option key={i} value={programIds[i]}>
      {p.name}
    </option>
  ));
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(start) && start <= "9999-12-02";
  if (!programIds.length)
    return <p>Сначала добавьте программу во вкладке «Тренировки».</p>;
  return (
    <>
      <h3>
        {plan[selected] ? "Заменить" : "Назначить"} на {dateLabel(selected)}
      </h3>
      <div className="choices">
        {data.programs.map((p, i) => (
          <button
            key={i}
            aria-pressed={plan[selected] === programIds[i]}
            onClick={() => assign(programIds[i])}
          >
            {p.name}
            {plan[selected] === programIds[i] ? (
              <Check size={18} />
            ) : (
              <ChevronRight size={18} />
            )}
          </button>
        ))}
      </div>
      {plan[selected] && (
        <button className="remove" onClick={() => assign()}>
          <Trash2 size={16} />
          Убрать из расписания
        </button>
      )}
      <div className="autoPlan">
        <h3>
          <Repeat2 size={20} />
          Автозаполнение через день
        </h3>
        <p>
          Между тренировками будет день отдыха. Назначения внутри периода
          заменятся.
        </p>
        <label>
          Дата начала
          <input
            type="date"
            value={start}
            max="9999-12-02"
            onChange={(e) => setStart(e.target.value)}
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label>
            Первая программа
            <select
              value={first}
              onChange={(e) => setFirst(e.target.value as ProgramId)}
            >
              {options}
            </select>
          </label>
          <label>
            Вторая программа
            <select
              value={second}
              onChange={(e) => setSecond(e.target.value as ProgramId)}
            >
              {options}
            </select>
          </label>
        </div>
        {([14, 30] as const).map((days) => (
          <button
            key={days}
            className={days === 14 ? "primary" : "secondary"}
            disabled={!valid}
            onClick={() => fill(days)}
          >
            Применить на {days} дней
            {valid && <span>до {dateLabel(shiftDay(start, days - 1))}</span>}
          </button>
        ))}
      </div>
    </>
  );
}
