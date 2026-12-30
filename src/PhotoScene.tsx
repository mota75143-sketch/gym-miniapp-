import { lazy, Suspense, useEffect, useState, useRef } from "react";
import {
  Camera,
  Plus,
  Minus,
  Rotate3D,
  Trash2,
  Sparkles,
  Images,
  UserRound,
} from "lucide-react";
import { dayKey } from "./services/storage";
import { gallery, compress, type Report } from "./services/gallery";
import { credentials } from "./services/telegram";
const Model = lazy(() => import("./Model"));
export type Photos = ReturnType<typeof gallery>;
const stamp = (day: string) => day.split("-").reverse().join(".");
export function PhotoScene({
  photos,
  weight,
}: {
  photos: Photos;
  weight?: number;
}) {
  const [reports, set] = useState<Report[]>([]),
    [idx, pick] = useState(-1),
    [busy, wait] = useState("load"),
    [message, tell] = useState(""),
    [mode, show] = useState<"avatar" | "model" | "compare">("avatar");
  const [zoom, scale] = useState(0),
    [galleryOpen, expand] = useState(false);
  const magnification = [1, 1.35, 1.7, 2.15][zoom];
  const file = useRef<HTMLInputElement>(null);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => {
    let live = true;
    photos
      .load()
      .then((arr) => {
        if (live) {
          set(arr);
          const recent = arr.reduce(
            (best, i, n) =>
              i.image && (i.generatedAt ?? 0) > (arr[best]?.generatedAt ?? 0)
                ? n
                : best,
            arr.length - 1,
          );
          pick(recent);
          wait("");
        }
      })
      .catch(() => tell("Не удалось открыть галерею."));
    return () => {
      live = false;
      pending.current?.abort();
    };
  }, [photos]);
  const selected = reports[idx],
    prev = reports[idx - 1];
  const active = reports.reduce<Report | undefined>(
    (a, r) =>
      r.image && (!a || (r.generatedAt ?? 0) >= (a.generatedAt ?? 0)) ? r : a,
    undefined,
  );
  const display = selected?.image ? selected : active;
  async function persist(arr: Report[], index = arr.length - 1) {
    await photos.save(arr);
    set(arr);
    pick(index);
  }
  async function upload(f: File) {
    wait("photo");
    tell("");
    const url = URL.createObjectURL(f);
    try {
      const photo = await compress(url);
      await persist([...reports, { day: dayKey(), photo, weight }]);
      show("avatar");
      expand(true);
      tell("Фото сохранено на устройстве. Аватар не изменён.");
    } catch {
      tell("Не удалось сохранить фото. Проверьте формат и свободное место.");
    } finally {
      URL.revokeObjectURL(url);
      wait("");
    }
  }
  async function generate() {
    if (
      !selected ||
      busy ||
      !confirm(
        "Передать выбранное фото сервису ИИ для создания аватара? Снимок должен быть в спортивной одежде. Другие фото и данные InBody отправляться не будут.",
      )
    )
      return;
    const request = new AbortController();
    pending.current = request;
    const timer = setTimeout(() => request.abort(), 115000);
    wait("ai");
    tell("");
    try {
      const res = await fetch("/api/avatar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: request.signal,
        body: JSON.stringify({ ...credentials(), photo: selected.photo }),
      });
      const result = await res.json();
      if (result.demo)
        return tell(
          "Фото сохранено. Для генерации нужен AI_API_KEY на сервере.",
        );
      if (!res.ok || !result.image)
        return tell(result.error || "Не удалось создать аватар.");
      const image = await compress(result.image);
      if (request.signal.aborted) return;
      await persist(
        reports.map((r, i) =>
          i === idx ? { ...r, image, generatedAt: Date.now() } : r,
        ),
        idx,
      );
      show("avatar");
      scale(0);
      tell("Аватар обновлён по выбранному снимку.");
    } catch {
      tell("Генерация недоступна. Фото осталось в галерее.");
    } finally {
      clearTimeout(timer);
      wait("");
      pending.current = null;
    }
  }
  return (
    <section className="avatar">
      <div className="between sceneBar">
        <div className="eyebrow">
          <i />
          {mode === "model"
            ? "3D-модель"
            : mode === "compare"
              ? "Фотоотчёты"
              : display
                ? "Аватар · " + stamp(display.day)
                : "Персонаж"}
        </div>
        <button
          className="viewMode"
          onClick={() => show(mode === "avatar" ? "model" : "avatar")}
        >
          {mode === "avatar" ? (
            <>
              <Rotate3D size={16} />
              3D
            </>
          ) : (
            <>
              <UserRound size={16} />
              Аватар
            </>
          )}
        </button>
      </div>
      {mode === "compare" && selected ? (
        <div className="comparison">
          {[prev, selected].map(
            (r, i) =>
              r && (
                <figure key={i}>
                  <img src={r.photo} alt="Фотоотчёт" />
                  <figcaption>{stamp(r.day)}</figcaption>
                </figure>
              ),
          )}
        </div>
      ) : (
        <div className={"stage" + (zoom ? " magnified" : "")}>
          <div className="podium" aria-hidden="true">
            <span />
            <i />
          </div>
          <div
            className="character"
            style={{ transform: "scale(" + magnification + ")" }}
          >
            {mode === "model" ? (
              <Suspense fallback={<p>Загружаем 3D…</p>}>
                <Model color="#c8ff00" level={0} />
              </Suspense>
            ) : (
              <img
                className={display ? "generated" : "starter"}
                src={display?.image || "/athlete.webp"}
                alt={display ? "Аватар по фото" : "Пример персонажа"}
              />
            )}
          </div>
          <div className="zoomTools">
            <button
              aria-label="Приблизить"
              disabled={zoom === 3}
              onClick={() => scale(zoom + 1)}
            >
              <Plus size={18} />
            </button>
            <button aria-label="Сбросить масштаб" onClick={() => scale(0)}>
              {magnification.toLocaleString("ru")}×
            </button>
            <button
              aria-label="Отдалить"
              disabled={!zoom}
              onClick={() => scale(zoom - 1)}
            >
              <Minus size={18} />
            </button>
          </div>
        </div>
      )}
      <div className="avatarCaption">
        {mode === "model"
          ? "Пример 3D · поверните пальцем"
          : mode === "compare"
            ? "Фото на устройстве"
            : display
              ? "Стилизация по фото · пропорции могут отличаться"
              : "Стартовый образ"}
      </div>
      <input
        hidden
        ref={file}
        type="file"
        accept="image/*"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void upload(f);
        }}
      />
      <div className="reportActions">
        <button
          className="primary"
          disabled={!!busy}
          onClick={() => file.current?.click()}
        >
          <Camera size={19} />
          {busy === "photo" ? "Сохраняем…" : "Добавить фотоотчёт"}
        </button>
        {selected && (
          <button
            className="photosButton"
            aria-expanded={galleryOpen}
            aria-label="Галерея фотоотчётов"
            onClick={() => {
              expand(!galleryOpen);
              tell("");
              if (mode === "compare") show("avatar");
            }}
          >
            <Images size={19} />
            {reports.length}
          </button>
        )}
      </div>
      {selected && galleryOpen && (
        <>
          <div className="strip">
            {reports.map((r, i) => (
              <button
                key={i}
                disabled={!!busy}
                aria-pressed={i === idx}
                onClick={() => {
                  pick(i);
                  show(r.image ? "avatar" : "compare");
                  tell("");
                }}
              >
                <img src={r.photo} alt={"Отчёт " + (i + 1)} />
                {stamp(r.day)}
              </button>
            ))}
          </div>
          <div className="between">
            <button
              className="accent gap-2 text-sm"
              onClick={() => show(mode === "compare" ? "avatar" : "compare")}
            >
              <Images size={16} />
              {mode === "compare"
                ? "К персонажу"
                : prev
                  ? "Сравнить фото"
                  : "Открыть фото"}
            </button>
            <button
              disabled={!!busy}
              aria-label="Удалить отчёт"
              onClick={async () => {
                if (
                  !confirm("Удалить выбранный снимок и связанный с ним аватар?")
                )
                  return;
                wait("delete");
                try {
                  await persist(reports.filter((r) => r !== selected));
                  tell("");
                  show("avatar");
                } catch {
                  tell("Не удалось удалить фото.");
                } finally {
                  wait("");
                }
              }}
            >
              <Trash2 size={17} />
            </button>
          </div>
          <button
            className="secondary mt-3"
            disabled={!!busy}
            onClick={generate}
          >
            <Sparkles size={17} className="accent" />
            {busy === "ai"
              ? "Создаём аватар…"
              : selected.image
                ? "Обновить аватар по фото"
                : "Создать аватар по фото"}
          </button>
        </>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
