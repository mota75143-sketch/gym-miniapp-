import assert from "node:assert/strict";
import { createServer } from "vite";
const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
  appType: "custom",
});
try {
  const { repository, begin, streak, toggleFreeze } = await vite.ssrLoadModule(
    "/src/services/storage.ts",
  );
  const old = {
    profile: { goal: "Рельеф" },
    version: 1,
    programs: ["A", "B"].map((name) => ({
      name,
      moves: [{ name: "Приседания", muscle: "Ноги", sets: 2, reps: 8 }],
    })),
    plannedWorkouts: { "2026-12-31": "full-body-b" },
    next: 1,
    history: [],
    active: null,
    weights: [],
    food: [
      {
        text: "Рис",
        day: "2026-12-31",
        kcal: 100,
        protein: 2,
        fat: 1,
        carbs: 22,
      },
    ],
  };
  const migrated = repository("test").parse(JSON.stringify(old));
  assert.equal(migrated.programs[1].id, migrated.plannedWorkouts["2026-12-31"]);
  assert.equal(begin(migrated).name, "B");
  assert.equal(migrated.food[0].meal, "Перекус");
  assert.equal(migrated.food[0].kcal, 100);
  assert.equal(migrated.profile.goal, "Сушка");
  assert.equal(migrated.programs[0].group, "Всё тело");
  const runs = {
    ...migrated,
    history: [
      { day: "2026-12-23" },
      { day: "2026-12-27" },
      { day: "2026-12-30" },
    ],
  };
  assert.equal(streak(runs, "2027-01-02"), 2);
  assert.equal(streak(runs, "2027-01-03"), 0);
  const frozen = { ...runs, ...toggleFreeze(runs, "2027-01-01") };
  assert.equal(streak(frozen, "2027-01-21"), 2);
  const thawed = { ...frozen, ...toggleFreeze(frozen, "2027-01-21") };
  assert.equal(streak(thawed, "2027-01-22"), 2);
  assert.equal(streak(thawed, "2027-01-23"), 0);
  const { normalizeFood } = await vite.ssrLoadModule("/api/food.ts");
  assert.equal(normalizeFood({ product_name: "Рис" }), undefined);
  assert.equal(
    normalizeFood({
      product_name: "Рис",
      brands: "Тест",
      nutriments: {
        energy_100g: 418,
        proteins_100g: "1",
        fat_100g: 0,
        carbohydrates_100g: 25,
      },
    }).kcal,
    100,
  );
  const { default: ai } = await vite.ssrLoadModule("/api/ai.ts");
  const { default: avatar } = await vite.ssrLoadModule("/api/avatar.ts");
  process.env.AI_API_KEY = "test";
  delete process.env.TELEGRAM_BOT_TOKEN;
  delete process.env.VERCEL;
  async function call(handler, body) {
    let status, result;
    await handler(
      {
        method: "POST",
        body: { telegramUserId: "test", initData: "", ...body },
      },
      {
        writeHead(code) {
          status = code;
        },
        end(s) {
          result = JSON.parse(s);
        },
      },
    );
    assert.equal(status, 200, JSON.stringify(result));
    return result;
  }
  const sample = {
    text: "Рис",
    grams: 100,
    kcal: 100,
    protein: 2,
    fat: 1,
    carbs: 22,
  };
  const replies = [
    { items: [sample] },
    { increase: "A", plateau: "B", adjust: "C" },
    { color: "#aabbcc", pose: "standing", note: "Тест" },
  ];
  const requests = [];
  globalThis.fetch = async (url, init) => {
    requests.push(
      init.body instanceof FormData ? init.body : JSON.parse(init.body),
    );
    return Response.json(
      url.endsWith("/images/edits")
        ? { data: [{ b64_json: "YWJj" }] }
        : {
            choices: [
              { message: { content: JSON.stringify(replies.shift()) } },
            ],
          },
    );
  };
  const profile = { goal: "Сила", age: 25, height: 170, weight: 70 };
  assert.deepEqual(
    (await call(ai, { type: "calculate_nutrition", payload: { text: "Рис" } }))
      .items,
    [sample],
  );
  await call(ai, {
    type: "analyze_progress",
    payload: { profile, history: [] },
  });
  assert.deepEqual(
    JSON.parse(requests[1].messages[1].content).profile,
    profile,
  );
  const photo = "data:image/jpeg;base64,/9j/2Q==";
  assert.ok((await call(avatar, { photo })).image);
  assert.equal(requests[2].get("image").type, "image/jpeg");
  assert.equal(
    Buffer.from(await requests[2].get("image").arrayBuffer()).toString(
      "base64",
    ),
    "/9j/2Q==",
  );
  assert.equal(requests.length, 3);
  const { parseInBody, inBodySchema } = await vite.ssrLoadModule(
    "/src/services/inbody.ts",
  );
  assert.deepEqual(
    parseInBody(
      "Вес (кг): 72,3\nМасса скелетных мышц 30\nBody Fat Mass (kg) 13.1\nPBF (%) 18\nTBW: 40,2\nИМТ 21.3\nBMR 1650\nVFL 5",
    ),
    {
      weight: "72.3",
      muscle: "30",
      fat: "13.1",
      percent: "18",
      water: "40.2",
      bmi: "21.3",
      bmr: "1650",
      visceral: "5",
    },
  );
  assert.equal(
    inBodySchema.safeParse({ day: "2026-01-02", percent: 120 }).success,
    false,
  );
  assert.deepEqual(migrated.inBody, []);
  console.log("Migration and API mocks OK");
} finally {
  await vite.close();
}
