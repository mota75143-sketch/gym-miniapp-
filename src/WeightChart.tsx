import { useId, useState } from "react";
import { Plus, ChevronRight, X, ChartSpline } from "lucide-react";
import type { Data } from "./services/storage";

type Rows = Data["weights"];
const number = (n: number) =>
  n.toLocaleString("ru", { maximumFractionDigits: 2 });
const stamp = (day: string) => day.split("-").reverse().join(".");
function Reading({ rows }: { rows: Rows }) {
  const last = rows.at(-1),
    prev = rows.at(-2);
  const delta =
    last && prev
      ? Math.round((last.value - prev.value) * 100) / 100
      : undefined;
  return (
    <span className="reading">
      <strong>
        {last ? number(last.value) : "—"} <small>кг</small>
      </strong>
      {delta !== undefined && (
        <span
          className="change"
          title="Изменение с прошлого замера"
          aria-label={`Изменение с прошлого замера ${number(delta)} кг`}
        >
          {delta > 0 ? "+" : ""}
          {number(delta)}
        </span>
      )}
    </span>
  );
}
function Trace({ rows, detail = false }: { rows: Rows; detail?: boolean }) {
  const id = useId();
  const points = rows.slice(detail ? -5 : -8);
  const values = points.map((p) => p.value);
  const lo = Math.min(...values),
    hi = Math.max(...values);
  const w = detail ? 328 : 168,
    h = detail ? 132 : 64;
  const left = detail ? 28 : 9,
    right = detail ? 28 : 16;
  const top = detail ? 32 : 12,
    bottom = detail ? 28 : 14;
  const range = Math.max(hi - lo, 1);
  const xy = values.map((v, i) => ({
    x:
      points.length === 1
        ? w / 2
        : left + (i * (w - left - right)) / (points.length - 1),
    y: top + (h - top - bottom) * (0.5 + ((lo + hi) / 2 - v) / range),
  }));
  const last = xy.at(-1);
  if (!last) return <span className="noWeight">Пока нет замеров</span>;
  const first = xy[0];
  let line = `M0 ${first.y} H${first.x}`;
  for (let i = 1; i < xy.length; i++) {
    const a = xy[i - 1],
      b = xy[i],
      dx = (b.x - a.x) * 0.43;
    line += ` C${a.x + dx} ${a.y} ${b.x - dx} ${b.y} ${b.x} ${b.y}`;
  }
  const single = points.length === 1;
  if (single) line += " H" + w;
  return (
    <svg
      className="weightChart"
      viewBox={`0 0 ${w} ${h}`}
      role="img"
      aria-label={points
        .map((p) => stamp(p.day) + " · " + number(p.value) + " кг")
        .join(", ")}
    >
      <defs>
        <linearGradient
          id={id + "line"}
          gradientUnits="userSpaceOnUse"
          x1="0"
          x2={w}
        >
          <stop stopColor="#c8ff00" stopOpacity="0" />
          <stop offset=".15" stopColor="#c8ff00" stopOpacity=".62" />
          <stop offset=".7" stopColor="#c8ff00" />
          <stop offset="1" stopColor="#deff66" stopOpacity={single ? 0 : 1} />
        </linearGradient>
        <linearGradient id={id + "area"} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#c8ff00" stopOpacity={single ? ".16" : ".33"} />
          <stop offset="1" stopColor="#c8ff00" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={id + "halo"}>
          <stop stopColor="#c8ff00" stopOpacity=".55" />
          <stop offset="1" stopColor="#c8ff00" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id + "fade"}>
          <stop stopColor="white" stopOpacity="0" />
          <stop offset=".21" stopColor="white" />
          <stop offset=".77" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <mask id={id + "mask"}>
          <rect width={w} height={h} fill={"url(#" + id + "fade)"} />
        </mask>
      </defs>
      <g mask={"url(#" + id + "mask)"}>
        {[0.24, 0.55, 0.86].map((n) => (
          <path
            key={n}
            d={`M0 ${h * n}H${w}`}
            stroke="#ffffff15"
            strokeDasharray="2 4"
          />
        ))}
        <path d={line + ` V${h} H0Z`} fill={"url(#" + id + "area)"} />
      </g>
      <path
        d={line}
        fill="none"
        stroke={"url(#" + id + "line)"}
        strokeWidth={detail ? 3 : 2.7}
        strokeLinecap="round"
      />
      {!single && (
        <path
          d={`M${last.x} ${last.y} V${h - (detail ? 18 : 4)}`}
          stroke="#c8ff0080"
          strokeDasharray="2 3"
        />
      )}
      <circle cx={last.x} cy={last.y} r="13" fill={"url(#" + id + "halo)"} />
      {xy.map(({ x, y }, i) => (
        <g key={i}>
          <circle
            cx={x}
            cy={y}
            r={i === xy.length - 1 ? 4.7 : detail ? 3.7 : 2.9}
            fill={i === xy.length - 1 ? "#c8ff00" : "#18191b"}
            stroke={i === xy.length - 1 ? "#16161a" : "#c8ff00"}
            strokeWidth="1.8"
          />
          {detail && (
            <>
              <text
                x={x}
                y={y - 13}
                textAnchor="middle"
                fill="white"
                fontWeight="600"
                fontSize="13"
              >
                {number(values[i])}
              </text>
              <text
                x={x}
                y={h - 2}
                textAnchor="middle"
                fill="#a8a8b0"
                fontSize="11"
              >
                {stamp(points[i].day).slice(0, 5)}
              </text>
            </>
          )}
        </g>
      ))}
    </svg>
  );
}
export function WeightChart({ rows }: { rows: Rows }) {
  return (
    <>
      <Reading rows={rows} />
      <Trace rows={rows} />
    </>
  );
}
export function WeightWidget({ rows, add }: { rows: Rows; add: () => void }) {
  const [expanded, toggle] = useState(false);
  return (
    <section id="weights">
      <div className="between">
        <h3>Динамика веса</h3>
        <button className="spark" aria-label="Записать новый вес" onClick={add}>
          <Plus size={15} />
          Записать
        </button>
      </div>
      {rows.length ? (
        <button
          className="weightSummary"
          aria-label="Все замеры"
          onClick={() => toggle(true)}
        >
          <span>
            <Reading rows={rows} />
            <small>{stamp(rows.at(-1)!.day)}</small>
          </span>
          <Trace rows={rows} />
          <ChevronRight size={16} />
        </button>
      ) : (
        <p>Добавьте первый замер, чтобы увидеть график.</p>
      )}
      {expanded && (
        <div className="shade sheet" onClick={() => toggle(false)}>
          <section
            role="dialog"
            aria-label="История веса"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="between">
              <h2>Динамика веса</h2>
              <button aria-label="Закрыть" onClick={() => toggle(false)}>
                <X />
              </button>
            </div>
            <div className="flex items-center gap-2 my-4">
              <ChartSpline size={18} className="accent" />
              <small>Последние замеры, кг</small>
            </div>
            <Trace rows={rows} detail />
            <h3 className="mt-6 mb-3">Все замеры</h3>
            {rows
              .slice()
              .reverse()
              .map((r, i) => (
                <div key={i} className="between historyItem">
                  <small>{stamp(r.day)}</small>
                  <b>{number(r.value)} кг</b>
                </div>
              ))}
          </section>
        </div>
      )}
    </section>
  );
}
