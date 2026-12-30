import { useState } from "react";
import { Sparkles } from "lucide-react";
import { athlete } from "./services/storage";
import { ask } from "./services/telegram";
import { Demo } from "./More";
import type { Props } from "./main";
import type { Result } from "./services/contracts";
export function Analysis({ data }: Pick<Props, "data">) {
  const [report, set] = useState<Result<"analyze_progress">>(),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  return (
    <>
      <section>
        <Sparkles className="accent mb-3" />
        <h2>{data.profile.goal}</h2>
        <p>
          ИИ получит параметры профиля и до 30 последних тренировок. Записано
          тренировок — {data.history.length}.
        </p>
        <button
          className="primary mt-4"
          disabled={busy}
          onClick={async () => {
            wait(true);
            fail("");
            try {
              set(
                await ask("analyze_progress", {
                  profile: athlete(data),
                  history: data.history.slice(-30).map((s) => ({
                    day: s.day,
                    minutes: Math.round(s.elapsed / 60000),
                    moves: s.moves.map((m) => [
                      m.name,
                      m.rows.filter((r) => r.done).map((r) => [r.kg, r.reps]),
                    ]),
                  })),
                }),
              );
            } catch (e) {
              fail((e as Error).message);
            } finally {
              wait(false);
            }
          }}
        >
          {busy ? "Анализируем…" : "Проанализировать мои тренировки"}
        </button>
        {error && <p>{error}</p>}
      </section>
      {report && (
        <>
          {report.demo && <Demo />}
          {[report.increase, report.plateau, report.adjust].map((v, i) => (
            <section key={i}>
              <h3>
                {
                  ["Рабочий вес", "Возможный застой", "Корректировка нагрузки"][
                    i
                  ]
                }
              </h3>
              <p>{v}</p>
            </section>
          ))}
        </>
      )}
    </>
  );
}
