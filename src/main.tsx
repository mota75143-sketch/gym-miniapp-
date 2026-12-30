import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  CalendarDays,
  Pencil,
  House,
  Dumbbell as Gym,
  Utensils,
  UserRound,
  Settings2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  ArrowUpRight,
  Plus,
  Flame,
  Snowflake,
  CircleHelp,
  TrendingUp,
  Activity,
  X,
  Layers,
  Sun,
  Moon,
} from "lucide-react";
import WebApp from "@twa-dev/sdk";
import {
  recordWeight,
  streak,
  toggleFreeze,
  shiftDay,
  repository,
  begin,
  dayKey,
  volume,
  type Data,
} from "./services/storage";
import { init, user, vibrate } from "./services/telegram";
import { Anatomy } from "./Anatomy";
import { WeightChart } from "./WeightChart";
import { useRef } from "react";
import { Dumbbell } from "./Dumbbell";
import { Schedule, dateLabel } from "./Schedule";
import { Workout } from "./Workout";
import { Diary } from "./Diary";
import { Programs } from "./Programs";
import { Profile } from "./Profile";
import { gallery } from "./services/gallery";

import "@fontsource-variable/inter";
import "./style.css";
init();
const repo = repository(String(user?.id ?? "local"));
const photos = gallery(String(user?.id ?? "local"));
const tabs = ["Главная", "Тренировки", "Питание", "Профиль"];
export type Props = { data: Data; save: (patch: Partial<Data>) => void };
const local = (day: string) => new Date(day + "T12:00");
function App() {
  const [data, set] = useState(repo.load),
    [tab, go] = useState(0),
    [modal, open] = useState(""),
    [selected, select] = useState(dayKey()),
    [now, tick] = useState(new Date());
  const today = dayKey(now);
  const jumpToWeight = useRef(false);
  const count = streak(data, today);
  useEffect(() => {
    const id = setInterval(() => tick(new Date()), 15000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    select(today);
  }, [today]);
  useEffect(() => {
    document.querySelector("main")?.scrollTo(0, 0);
    window.scrollTo(0, 0);
    if (tab === 3 && jumpToWeight.current) {
      document.getElementById("weights")?.scrollIntoView({ block: "center" });
      jumpToWeight.current = false;
    }
  }, [tab, !!data.active]);
  useEffect(() => {
    if (!WebApp.isVersionAtLeast("6.1")) return;
    const back = () => (modal ? open("") : go(0));
    const b = WebApp.BackButton;
    if (tab || modal) b.show().onClick(back);
    else b.hide();
    return () => {
      b.offClick(back);
    };
  }, [tab, modal]);
  useEffect(() => {
    if (WebApp.isVersionAtLeast("6.2")) {
      if (data.active) WebApp.enableClosingConfirmation();
      else WebApp.disableClosingConfirmation();
    }
  }, [!!data.active]);
  function save(patch: Partial<Data>) {
    const next = { ...data, ...patch };
    try {
      repo.save(next);
      set(next);
    } catch {
      alert("Не удалось сохранить запись. Проверьте свободное место.");
    }
  }
  const rest = data.active?.rest;
  useEffect(() => {
    if (!rest || rest.since === null || !data.active) return;
    const active = data.active;
    const deadline = rest.since + rest.elapsed;
    let fired = false;
    function check() {
      if (!fired && Date.now() >= deadline) {
        fired = true;
        vibrate();
        save({ active: { ...active, rest: null } });
      }
    }
    const id = window.setTimeout(check, Math.max(0, deadline - Date.now()));
    document.addEventListener("visibilitychange", check);
    return () => {
      clearTimeout(id);
      document.removeEventListener("visibilitychange", check);
    };
  }, [data]);
  const shift = (n: number) => shiftDay(selected, n);
  const week = Array.from({ length: 7 }, (_, i) =>
    shift(i - ((local(selected).getDay() + 6) % 7)),
  );
  const logs = (d: string) => data.history.filter((s) => s.day === d);
  const series = week.map((d) => logs(d).reduce((n, s) => n + volume(s), 0));
  const planned = data.plannedWorkouts[selected];
  const programIndex = (id: string) =>
    data.programs.findIndex((p) => p.id === id);
  const p = data.programs[programIndex(planned)];
  const schedule = () => open("Расписание");
  const upcoming = Object.keys(data.plannedWorkouts)
    .filter((d) => d > selected && d >= today)
    .sort()[0];
  const start = () => {
    if (!planned || data.active) return;
    if (
      selected !== today &&
      !confirm(
        "Начать сейчас? Тренировка запишется за сегодня. Расписание не изменится.",
      )
    )
      return;
    const next = programIndex(planned);
    save({ next, active: begin({ ...data, next }) });
    select(today);
    go(1);
  };
  const hour = now.getHours(),
    night = hour < 5 || hour >= 18;
  const active = tab === 1 && data.active;
  return (
    <main className={active ? "" : "withTabs"}>
      {tab === 0 && (
        <>
          <header className="between">
            <div>
              <div className="flex items-center gap-2 text-sm text-[#bcbcc2]">
                {night ? <Moon size={16} /> : <Sun size={16} />}
                {hour < 5
                  ? "Доброй ночи"
                  : hour < 12
                    ? "Доброе утро"
                    : hour < 18
                      ? "Добрый день"
                      : "Добрый вечер"}
                {user ? ", " + user.first_name : ""}!
              </div>
              <h1>Тренировка</h1>
            </div>
            <button
              className={"streak " + (data.frozenSince ? "ice" : "")}
              aria-label="Серия тренировок"
              onClick={() => open("Серия тренировок")}
            >
              {data.frozenSince ? (
                <Snowflake size={17} />
              ) : (
                <Flame size={17} fill="currentColor" />
              )}
              {count} тр.
            </button>
            <button
              aria-label="Настройки"
              className="circle"
              onClick={() => open("Настройки")}
            >
              <Settings2 />
            </button>
          </header>
          <div className="between mt-4 mb-2">
            <button
              className="font-semibold capitalize"
              onClick={() => select(today)}
            >
              {local(selected)
                .toLocaleDateString("ru", { month: "long", year: "numeric" })
                .replace(" г.", "")}
            </button>
            <div className="flex items-center">
              <button className="scheduleLink" onClick={schedule}>
                <CalendarDays size={15} />
                Расписание
              </button>
              <button
                aria-label="Предыдущая неделя"
                onClick={() => select(shift(-7))}
              >
                <ChevronLeft />
              </button>
              <button
                aria-label="Следующая неделя"
                onClick={() => select(shift(7))}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
          <div className="week">
            {week.map((d, i) => (
              <button
                key={d}
                aria-pressed={selected === d}
                aria-label={
                  dateLabel(d) +
                  (logs(d).length
                    ? ", выполнено"
                    : data.plannedWorkouts[d]
                      ? ", запланировано"
                      : "")
                }
                className={selected === d ? "on" : ""}
                onClick={() => select(d)}
              >
                <small>{["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"][i]}</small>
                {Number(d.slice(-2))}
                {logs(d).length ? (
                  <i className="completed" />
                ) : (
                  data.plannedWorkouts[d] && <i className="planned" />
                )}
              </button>
            ))}
          </div>
          {selected !== today && (
            <div className="between mt-2">
              <small>{dateLabel(selected)}</small>
              <button className="accent text-sm" onClick={() => select(today)}>
                Сегодня
              </button>
            </div>
          )}
          {data.active && (
            <button className="resume" onClick={() => go(1)}>
              <span>{data.active.name} · в процессе</span>
              <b>Продолжить</b>
            </button>
          )}
          {logs(selected).map((s, i) => (
            <section key={i}>
              <details>
                <summary>
                  {s.name} · {Math.round(volume(s))} кг ·{" "}
                  {Math.ceil(s.elapsed / 60000)} мин
                </summary>
                {s.moves.map((m, j) => (
                  <p key={j}>
                    {m.name} ·{" "}
                    {m.rows.map((r) => r.kg + "×" + r.reps).join(", ")}
                  </p>
                ))}
              </details>
            </section>
          ))}
          {p ? (
            <section className="hero">
              <Anatomy group={p.group} />
              <div className="relative">
                <div className="eyebrow">
                  <i />
                  {selected === today
                    ? "На сегодня"
                    : "На " + dateLabel(selected)}
                </div>
                <div className="planName flex items-center gap-2 my-2">
                  <h2>{p.name}</h2>
                  <button
                    className="tiny"
                    aria-label="Изменить назначение"
                    onClick={schedule}
                  >
                    <Pencil size={14} />
                  </button>
                </div>
                <div className="tags">
                  <span>
                    <Clock3 />
                    {Math.ceil(
                      (p.moves.reduce((n, m) => n + m.sets, 0) * 3.5) / 5,
                    ) * 5}{" "}
                    мин
                  </span>
                  <span>
                    <Layers />
                    {p.moves.length} упр.
                  </span>
                </div>
                <div className="moves">
                  {p.moves.map((m, i) => (
                    <div key={i}>
                      <small>{String(i + 1).padStart(2, "0")}</small>
                      <span>{m.name}</span>
                      <b>
                        {m.sets} × {m.reps}
                      </b>
                    </div>
                  ))}
                </div>
                {!data.active && (
                  <button className="primary start" onClick={start}>
                    Начать тренировку
                    <span>
                      <ArrowUpRight size={23} />
                    </span>
                  </button>
                )}
              </div>
            </section>
          ) : (
            <section className="hero offDay">
              <div className="restHeader">
                <div>
                  <div className="eyebrow">
                    <i />
                    {selected === today ? "Сегодня" : dateLabel(selected)}
                  </div>
                  <h2>
                    {logs(selected).length
                      ? "Выполнено"
                      : data.active?.day === selected
                        ? "В процессе"
                        : "День отдыха"}
                  </h2>
                  <p>Нет запланированной тренировки</p>
                </div>
                <Dumbbell />
              </div>
              <div>
                <button className="primary" onClick={schedule}>
                  <Plus size={18} />
                  Назначить тренировку на этот день
                </button>
                {upcoming && (
                  <button className="nextDate" onClick={() => select(upcoming)}>
                    Далее · {dateLabel(upcoming)} ·{" "}
                    {
                      data.programs[
                        programIndex(data.plannedWorkouts[upcoming])
                      ].name
                    }
                    <ChevronRight size={16} />
                  </button>
                )}
              </div>
            </section>
          )}
          <div className="grid grid-cols-2 gap-3 mt-3">
            <button className="widget" onClick={() => open("Тоннаж")}>
              <div>
                <Activity />
                Тоннаж <CircleHelp className="ml-auto" size={15} />
              </div>
              <strong>
                {Math.round(series.reduce((a, b) => a + b, 0)).toLocaleString(
                  "ru",
                )}{" "}
                <small>кг</small>
              </strong>
              <div className="bars">
                {series.map((v, i) => (
                  <i
                    key={i}
                    style={{
                      height: 4 + (v / Math.max(1, ...series)) * 27,
                      opacity: v ? 1 : 0.22,
                    }}
                  />
                ))}
              </div>
              <small>За неделю</small>
            </button>
            <button
              className="widget weightWidget"
              onClick={() => {
                jumpToWeight.current = true;
                go(3);
              }}
            >
              <div>
                <TrendingUp />
                Динамика веса
              </div>
              <WeightChart rows={data.weights} />
            </button>
          </div>
        </>
      )}
      {tab === 1 &&
        (data.active ? (
          <Workout data={data} save={save} back={() => go(0)} />
        ) : (
          <Programs data={data} save={save} />
        ))}
      {tab === 2 && <Diary data={data} save={save} />}
      {tab === 3 && (
        <Profile
          data={data}
          save={save}
          photos={photos}
          addWeight={() => open("Мой вес")}
          backup={() => open("Резервная копия")}
        />
      )}
      {!active && (
        <nav>
          {[House, Gym, Utensils, UserRound].map((Icon, i) => (
            <button
              key={i}
              aria-label={tabs[i]}
              className={tab === i ? "on" : ""}
              onClick={() => go(i)}
            >
              <Icon />
              {i === 1 && data.active && <i />}
            </button>
          ))}
        </nav>
      )}
      {modal && (
        <div className="shade sheet" onClick={() => open("")}>
          <section onClick={(e) => e.stopPropagation()}>
            <div className="between mb-4">
              <h2>{modal}</h2>
              <button aria-label="Закрыть" onClick={() => open("")}>
                <X />
              </button>
            </div>
            {modal === "Тоннаж" ? (
              <>
                <p>
                  Тоннаж — суммарный вес, поднятый за выбранную неделю. Для
                  одинаковых подходов это вес × повторения × подходы. Если вес
                  менялся, складываем результаты каждого подхода.
                </p>
                <p>
                  Показатель помогает следить за нагрузкой и сравнивать силовую
                  работу по неделям. Учитываются только выполненные подходы.
                </p>
              </>
            ) : modal === "Серия тренировок" ? (
              <>
                <h3 className="accent">{count} тр. подряд</h3>
                <p>
                  Между тренировками можно отдыхать два дня. На третий день ещё
                  можно продолжить серию. На четвёртый день без тренировки
                  счётчик обнулится.
                </p>
                <p>
                  На время отпуска или болезни можно остановить отсчёт дней.
                  После разморозки он продолжится с той же отметки. Завершённые
                  тренировки засчитываются и во время паузы.
                </p>
                <button
                  role="switch"
                  aria-checked={!!data.frozenSince}
                  className="freeze"
                  onClick={() => save(toggleFreeze(data, today))}
                >
                  <Snowflake size={18} />
                  Заморозить серию
                  <span />
                </button>
              </>
            ) : modal === "Расписание" ? (
              <Schedule
                selected={selected}
                data={data}
                apply={(plannedWorkouts, day) => {
                  save({ plannedWorkouts });
                  select(day);
                  open("");
                }}
              />
            ) : modal === "Мой вес" ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const value = Number(
                    new FormData(e.currentTarget)
                      .get("weight")
                      ?.toString()
                      .replace(",", "."),
                  );
                  if (!(value > 0 && value <= 2000))
                    return alert("Проверьте вес");
                  save({
                    weights: recordWeight(data, value, today),
                  });
                  open("");
                }}
              >
                <input
                  autoFocus
                  name="weight"
                  inputMode="decimal"
                  required
                  placeholder="Вес в кг"
                  defaultValue={data.weights.at(-1)?.value}
                />
                <button className="primary mt-3">Сохранить за сегодня</button>
              </form>
            ) : (
              <>
                <p>
                  Данные хранятся на устройстве. Экспорт включает личные
                  фотографии.
                </p>
                <button
                  className="primary my-3"
                  onClick={async () => {
                    try {
                      repo.export({ ...data, reports: await photos.load() });
                    } catch {
                      alert("Не удалось прочитать галерею");
                    }
                  }}
                >
                  Экспорт JSON
                </button>
                <label className="secondary">
                  Импорт JSON
                  <input
                    hidden
                    type="file"
                    accept=".json"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (!f) return;
                      try {
                        const raw = await f.text();
                        const parsed = repo.parse(raw);
                        const reports = JSON.parse(raw).reports;
                        if (
                          confirm(
                            reports
                              ? "Заменить все записи и фотоотчёты данными из копии?"
                              : "Заменить записи из копии? Текущая галерея сохранится.",
                          )
                        ) {
                          if (reports) await photos.save(photos.parse(reports));
                          save(parsed);
                          go(0);
                          open("");
                        }
                      } catch {
                        alert("Некорректная резервная копия");
                      }
                    }}
                  />
                </label>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
