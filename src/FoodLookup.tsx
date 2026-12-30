import { useEffect, useRef, useState } from "react";
import { Camera, ScanBarcode, Search } from "lucide-react";
import WebApp from "@twa-dev/sdk";
import type { Result } from "./services/contracts";
import { product } from "./services/storage";
type Food = Result<"calculate_nutrition">["items"][number];
function preview(p: Food) {
  return (
    p.kcal + " ккал · Б " + p.protein + " / Ж " + p.fat + " / У " + p.carbs
  );
}
function portion(p: Food, weight: string) {
  const grams = Number(weight.replace(",", "."));
  const scale = (n: number) => +((n * grams) / 100).toFixed(1);
  return product.safeParse({
    ...p,
    grams,
    kcal: scale(p.kcal),
    protein: scale(p.protein),
    fat: scale(p.fat),
    carbs: scale(p.carbs),
  }).data;
}
export function FoodLookup({
  scanner,
  add,
}: {
  scanner: boolean;
  add: (value: Food) => void;
}) {
  const [query, edit] = useState(""),
    [rows, set] = useState<Food[]>([]),
    [current, choose] = useState<Food>(),
    [grams, weigh] = useState("100"),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const file = useRef<HTMLInputElement>(null),
    controller = useRef<AbortController | null>(null);
  const telegram =
    WebApp.platform !== "unknown" && WebApp.isVersionAtLeast("6.4");
  useEffect(
    () => () => {
      controller.current?.abort();
    },
    [],
  );
  const amount = current && portion(current, grams);
  function select(item?: Food) {
    choose(item);
    weigh("100");
  }
  async function lookup(value: string) {
    const term = value.trim();
    edit(term);
    fail("");
    set([]);
    select();
    if (scanner ? !/^\d{8,14}$/.test(term) : term.length < 2)
      return fail(
        scanner
          ? "Введите от 8 до 14 цифр штрихкода."
          : "Введите хотя бы два символа.",
      );
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    wait(true);
    try {
      const r = await fetch(
        "/api/food?" + (scanner ? "barcode=" : "q=") + encodeURIComponent(term),
        { signal: request.signal },
      );
      const data = await r.json();
      if (!r.ok) return fail(data.error || "Ошибка поиска.");
      if (!data.items.length)
        return fail(
          data.incomplete
            ? "В базе нет полных данных КБЖУ. Введите их вручную."
            : "Продукт не найден. Уточните запрос или добавьте вручную.",
        );
      if (scanner) select(data.items[0]);
      else set(data.items);
    } catch {
      if (!request.signal.aborted) fail("Нет связи с базой продуктов.");
    } finally {
      if (!request.signal.aborted) wait(false);
    }
  }
  function scan() {
    if (telegram)
      try {
        WebApp.showScanQrPopup(
          { text: "Наведите камеру на QR-код товара" },
          (text) => {
            const code = text
              .trim()
              .match(/(?:^|\/01\/|\/product\/)(\d{8,14})(?:$|[/?#])/)?.[1];
            if (code) void lookup(code);
            else
              fail("В QR-коде нет номера товара. Попробуйте снимок штрихкода.");
            return true;
          },
        );
        return;
      } catch {
        /* Use local decoding when Telegram cannot open its camera. */
      }
    file.current?.click();
  }
  return (
    <div className="lookup">
      {scanner && (
        <>
          <button className="secondary" disabled={busy} onClick={scan}>
            <ScanBarcode size={19} />
            Сканировать штрихкод
          </button>
          {telegram && (
            <button
              className="accent text-sm my-2"
              onClick={() => file.current?.click()}
            >
              <Camera size={16} /> Полосатый код EAN / UPC по фото
            </button>
          )}
          <input
            ref={file}
            hidden
            type="file"
            accept="image/*"
            capture="environment"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              wait(true);
              fail("");
              try {
                const { decodeBarcode } = await import("./services/barcode");
                await lookup(await decodeBarcode(f));
              } catch {
                fail("Код не прочитан. Снимите его крупнее или введите цифры.");
                wait(false);
              }
            }}
          />
          <p>
            {telegram
              ? "Сканер Telegram читает QR. Для обычного штрихкода используйте фото."
              : "Сфотографируйте штрихкод или введите цифры."}{" "}
            Снимок остаётся на устройстве.
          </p>
        </>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void lookup(query);
        }}
      >
        <input
          disabled={busy}
          inputMode={scanner ? "numeric" : "search"}
          maxLength={scanner ? 14 : 100}
          placeholder={scanner ? "Цифры штрихкода" : "Название или бренд"}
          aria-label={scanner ? "Штрихкод" : "Название или бренд"}
          value={query}
          onChange={(e) => {
            edit(e.target.value);
            select();
            set([]);
            fail("");
          }}
        />
        <button className="circle on" aria-label="Найти" disabled={busy}>
          <Search size={19} />
        </button>
      </form>
      {busy && <p>Поиск…</p>}
      {error && <p role="alert">{error}</p>}
      {current ? (
        <>
          <h3>{current.text}</h3>
          <p>На 100 г · {preview(current)}</p>
          <label>
            Вес порции (г)
            <input
              inputMode="decimal"
              value={grams}
              onFocus={(e) => e.target.select()}
              onChange={(e) => weigh(e.target.value)}
            />
          </label>
          <p>{amount ? preview(amount) : "Проверьте вес"}</p>
          <button
            className="primary my-3"
            disabled={!amount}
            onClick={() => amount && add(amount)}
          >
            Сохранить порцию
          </button>
          {!!rows.length && (
            <button className="accent" onClick={() => select()}>
              К результатам
            </button>
          )}
        </>
      ) : (
        rows.map((p, i) => (
          <button className="result" key={i} onClick={() => select(p)}>
            <b>{p.text}</b>
            <small>На 100 г · {preview(p)}</small>
          </button>
        ))
      )}
      <small>
        Данные{" "}
        <a
          href="https://world.openfoodfacts.org/"
          target="_blank"
          rel="noreferrer"
        >
          Open Food Facts
        </a>{" "}
        · ODbL
      </small>
    </div>
  );
}
