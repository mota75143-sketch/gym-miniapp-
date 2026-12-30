export function Demo() {
  return (
    <p className="notice">
      Демо · показан пример. Для реального ответа добавьте AI_API_KEY в
      .env.local или в настройки окружения Vercel.
    </p>
  );
}
export function Switch({
  labels,
  value,
  set,
}: {
  labels: string[];
  value: number;
  set: (i: number) => void;
}) {
  return (
    <div className="switch">
      {labels.map((l, i) => (
        <button
          key={i}
          type="button"
          className={value === i ? "on" : ""}
          onClick={() => set(i)}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
