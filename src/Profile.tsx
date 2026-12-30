import { useState } from "react";
import { Database, Pencil, Target, X } from "lucide-react";
import type { Props } from "./main";
import {
  goals,
  profileSchema,
  recordWeight,
  athlete,
} from "./services/storage";
import { WeightWidget } from "./WeightChart";
import { InBody } from "./InBody";
import { PhotoScene, type Photos } from "./PhotoScene";
export function Profile({
  data,
  save,
  photos,
  backup,
  addWeight,
}: Props & { photos: Photos; backup: () => void; addWeight: () => void }) {
  const info = athlete(data);
  const [goal, choose] = useState(info.goal),
    [editing, edit] = useState(false);
  const sex =
    info.sex === "М"
      ? "Мужской"
      : info.sex === "Ж"
        ? "Женский"
        : "Пол не указан";
  const age = info.age;
  const ageLabel = age
    ? age +
      " " +
      (age % 10 === 1 && age % 100 !== 11
        ? "год"
        : [2, 3, 4].includes(age % 10) && !(age % 100 >= 12 && age % 100 <= 14)
          ? "года"
          : "лет")
    : "Возраст не указан";
  const stats = [
    ["Рост", info.height, "см"],
    ["Вес", info.weight, "кг"],
    ["Целевой вес", info.target, "кг"],
  ] as const;
  const fields = {
    age: "Возраст (лет)",
    height: "Рост (см)",
    weight: "Текущий вес (кг)",
    target: "Целевой вес (кг)",
  };
  return (
    <>
      <div className="between">
        <h1>Профиль</h1>
        <button
          className="backupIcon"
          aria-label="Экспорт / Импорт резервной копии (JSON)"
          onClick={backup}
        >
          <Database size={17} />
          Резервная копия
        </button>
      </div>
      <PhotoScene weight={info.weight} photos={photos} />
      <section className="profileFacts">
        <div className="between">
          <div className="goalTitle">
            <span>
              <Target size={23} />
            </span>
            <div>
              <h3>Цель · {info.goal}</h3>
              <small>
                {sex} · {ageLabel}
              </small>
            </div>
          </div>
          <button
            className="editFacts"
            onClick={() => {
              choose(info.goal);
              edit(true);
            }}
            aria-label="Редактировать профиль"
          >
            <Pencil size={17} />
          </button>
        </div>
        <dl>
          {stats.map(([label, value, unit]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                {value?.toLocaleString("ru") ?? "—"} <small>{unit}</small>
              </dd>
            </div>
          ))}
        </dl>
      </section>
      {editing && (
        <div className="shade sheet" onClick={() => edit(false)}>
          <section
            role="dialog"
            aria-label="Параметры профиля"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="between mb-5">
              <h2>Параметры профиля</h2>
              <button aria-label="Закрыть" onClick={() => edit(false)}>
                <X />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                const number = (key: string) =>
                  fd.get(key)
                    ? Number(String(fd.get(key)).replace(",", "."))
                    : undefined;
                const weight = number("weight");
                const profile = profileSchema.safeParse({
                  goal,
                  sex: fd.get("sex") || undefined,
                  age: number("age"),
                  height: number("height"),
                  target: number("target"),
                });
                if (
                  !profile.success ||
                  (weight !== undefined && !(weight > 0 && weight <= 2000))
                )
                  return alert("Проверьте введённые параметры");
                save({
                  profile: profile.data,
                  ...(weight && weight !== info.weight
                    ? { weights: recordWeight(data, weight) }
                    : {}),
                });
                edit(false);
              }}
            >
              <h3>Главная цель</h3>
              <div className="goals">
                {goals.map((g) => (
                  <button
                    key={g}
                    type="button"
                    className={goal === g ? "on" : ""}
                    onClick={() => {
                      choose(g);
                    }}
                  >
                    {g}
                  </button>
                ))}
              </div>
              <label>
                Пол
                <select name="sex" defaultValue={info.sex}>
                  <option value="">Не указан</option>
                  <option value="М">Мужской</option>
                  <option value="Ж">Женский</option>
                </select>
              </label>
              <div className="formGrid">
                {(Object.keys(fields) as (keyof typeof fields)[]).map((k) => (
                  <label key={k}>
                    {fields[k]}
                    <input
                      key={k === "weight" ? info.weight : k}
                      name={k}
                      required={k === "weight" && !!info.weight}
                      inputMode={k === "age" ? "numeric" : "decimal"}
                      defaultValue={info[k]}
                      placeholder="—"
                    />
                  </label>
                ))}
              </div>
              <button className="primary mt-5">Сохранить профиль</button>
            </form>
          </section>
        </div>
      )}
      <WeightWidget rows={data.weights} add={addWeight} />
      <InBody data={data} save={save} />
    </>
  );
}
