import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(4000);
  page.on("pageerror", (e) => console.error(e));
  page.on("dialog", (d) => d.accept());
  await page.goto("http://localhost:5173");
  const click = (t) => page.getByText(t, { exact: true }).first().click();
  const btn = (t) =>
    page.getByRole("button", { name: t, exact: true }).first().click();
  await page.waitForSelector("header");
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "node_modules/home.png" });
  for (const width of [320, 375, 390, 430, 510]) {
    await page.setViewportSize({ width, height: 844 });
    const gap = await page
      .locator(".offDay")
      .evaluate(
        (card) =>
          card.querySelector(".primary").getBoundingClientRect().top -
          card.querySelector(".bell").getBoundingClientRect().bottom,
      );
    assert(gap >= 23, `Rest card gap at ${width}px: ${gap}`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await btn("Серия тренировок");
  await page.getByRole("switch").click();
  await btn("Закрыть");
  await page.reload();
  await page.waitForSelector(".ice");
  await btn("Серия тренировок");
  await page.getByRole("switch").click();
  await btn("Закрыть");
  await click("Тоннаж");
  await btn("Закрыть");
  await click("Динамика веса");
  await btn("Записать новый вес");
  await page.locator(".sheet [name=weight]").fill("70,5");
  await click("Сохранить за сегодня");

  await btn("Главная");
  const plan = () =>
    page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("strength.v1.local")).plannedWorkouts,
    );
  await btn("Следующая неделя");
  await btn("Назначить тренировку на этот день");
  await page.screenshot({ path: "node_modules/sheet.png" });
  await btn("Full Body B");
  await page.locator(".hero h2", { hasText: "Full Body B" }).waitFor();
  await btn("Изменить назначение");
  await btn("Full Body A");
  await btn("Изменить назначение");
  await btn("Убрать из расписания");
  assert.deepEqual(await plan(), {});
  await btn("Предыдущая неделя");
  await btn("Расписание");
  await page.locator("input[type=date]").fill("2032-02-27");
  await page.locator(".autoPlan select").first().selectOption("full-body-b");
  await page.locator(".autoPlan select").last().selectOption("full-body-a");
  await page.getByText("Применить на 30 дней").click();
  assert.equal(Object.keys(await plan()).length, 15);
  assert.equal((await plan())["2032-02-29"], "full-body-a");
  assert.equal((await plan())["2032-02-28"], undefined);
  await btn("Сегодня");
  await btn("Расписание");
  await page.getByText("Применить на 14 дней").click();
  assert.equal(Object.keys(await plan()).length, 22);
  await page.reload();
  await page.locator(".week .on .planned").waitFor();
  await page.screenshot({ path: "node_modules/planned.png" });
  const dotColor = (selector) =>
    page
      .locator(selector)
      .first()
      .evaluate((dot) => getComputedStyle(dot).backgroundColor);
  assert.equal(await dotColor(".week .on .planned"), "rgb(11, 11, 13)");
  await page.locator(".week button:not(.on)").first().click();
  assert.equal(
    await dotColor(".week button:not(.on) .planned"),
    "rgb(200, 255, 0)",
  );
  await btn("Сегодня");
  await click("Начать тренировку");
  const weight = page
    .getByRole("textbox", { name: "вес", exact: true })
    .first();
  await weight.tap();
  assert.equal(await weight.getAttribute("inputmode"), "decimal");
  await page.keyboard.type("67,5");
  await weight.blur();
  assert.equal(await weight.inputValue(), "67.5");

  await btn("Увеличить вес");
  await btn("Отметить подход");
  await page.reload();
  await click("Продолжить");
  await click("+15с");
  await page.screenshot({ path: "node_modules/session.png" });
  await btn("Пауза отдыха");
  await click("-15с");
  await btn("Пауза отдыха");
  await btn("Пауза или старт");
  await btn("Пауза или старт");
  await click("Пропустить");
  await page.getByRole("button", { name: "Отметить подход" }).nth(1).click();
  for (let i = 0; i < 6; i++) await click("-15с");
  await page.waitForSelector(".rest", { state: "hidden" });
  await page.locator(".spark:enabled").first().click();
  await click("Заменить");
  await click("Завершить");

  await btn("Тренировки");
  await page.screenshot({ path: "node_modules/programs.png" });
  await btn("Добавить тренировку");
  await page.screenshot({ path: "node_modules/editor.png" });
  await page.locator(".muscles button").nth(3).click();
  await page.getByLabel("Название программы").fill("Ноги");
  await page.locator(".programEdit select").selectOption("0");
  await btn("Добавить упражнение");
  await page.getByPlaceholder("Название").last().fill("Планка");
  await page.getByPlaceholder("Группа мышц").last().fill("Кор");
  await btn("Сохранить программу");
  await page.locator(".programCard h2", { hasText: "Ноги" }).waitFor();
  await page.getByText("Редактировать").last().click();
  await btn("Удалить программу");
  await btn("Профиль");
  await btn("Редактировать профиль");
  await btn("Сила");
  await btn("Закрыть");
  assert.equal(
    await page.locator(".goalTitle h3").innerText(),
    "Цель · Поддержание",
  );
  await btn("Редактировать профиль");
  await page.getByLabel("Возраст (лет)").fill("26");
  await page.getByLabel("Рост (см)").fill("175");
  await page.locator("[name=sex]").selectOption("М");
  await btn("Сила");
  await btn("Сохранить профиль");
  await page.evaluate(() => document.querySelector("main").scrollTo(0, 0));
  await page.waitForTimeout(800);
  await page.screenshot({ path: "node_modules/profile.png" });
  await btn("Приблизить");
  await btn("Приблизить");
  await btn("Приблизить");
  await page.waitForTimeout(400);
  await page.screenshot({ path: "node_modules/zoom.png" });
  assert(await page.getByLabel("Приблизить").isDisabled());
  await btn("Отдалить");
  await btn("Сбросить масштаб");
  await btn("3D");
  await page.waitForSelector(".character canvas,.character .fallback");
  await page.waitForTimeout(450);
  await page.screenshot({path:"node_modules/3d.png"});
  await btn("Аватар");
  await page.locator(".inBody .spark").click();
  await page
    .getByLabel("Текст отчёта")
    .fill("Вес (кг): 71,5\nSMM: 30,4\nTBW 44");
  await btn("Заполнить из текста");
  await page.locator(".inBody input[type=date]").fill("2026-11-12");
  assert.equal(
    await page.getByLabel("Скелетные мышцы, кг").inputValue(),
    "30.4",
  );
  await btn("Сохранить замеры");
  await page
    .locator(".inBody")
    .getByText("12.11.2026 · 71.5 кг", { exact: true })
    .waitFor();
  let uploads = [];
  await page.route("**/api/avatar", (route) => {
    uploads.push(route.request().postDataJSON());
    return route.fulfill({
      json: uploads.length === 1 ? { demo: true } : { image: uploads[0].photo },
    });
  });
  for (const img of ["home", "programs"]) {
    await page
      .locator(".avatar input")
      .setInputFiles("node_modules/" + img + ".png");
    await page.locator(".avatar .primary:enabled").waitFor();
  }
  assert.equal(await page.locator(".strip img").count(), 2);
  assert.equal(uploads.length, 0);
  await btn("Создать аватар по фото");
  await page.getByText(/Для генерации нужен/).waitFor();
  assert.equal(uploads.length, 1);
  assert.deepEqual(Object.keys(uploads[0]).sort(), [
    "initData",
    "photo",
    "telegramUserId",
  ]);
  await btn("Создать аватар по фото");
  await page.locator(".stage .generated").waitFor();
  const savedAvatar = await page.locator(".stage img").getAttribute("src");
  await page.locator(".avatar input").setInputFiles("node_modules/home.png");
  await page.locator(".strip img").nth(2).waitFor();
  assert.equal(uploads.length, 2);
  assert.equal(
    await page.locator(".stage img").getAttribute("src"),
    savedAvatar,
  );
  await btn("Тренировки");
  await btn("ИИ-анализ");
  await click("Проанализировать мои тренировки");
  await page.getByText("Возможный застой").waitFor();
  await btn("Питание");
  await btn("Добавить");
  await btn("Через ИИ");
  await page.locator("textarea").fill("гречка");
  await click("Рассчитать КБЖУ");
  await page
    .locator(".sheet")
    .getByText(/Сохранить ·/)
    .click();
  assert.equal(await page.locator(".meal .foodRow").count(), 3);
  await page.screenshot({ path: "node_modules/diary.png" });
  await page.locator(".mealToggle").first().click();
  await page.screenshot({ path: "node_modules/closed.png" });
  for (const width of [320, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    assert(
      await page.locator(".meal").evaluateAll((meals) =>
        meals.every((el) => {
          const midpoint = (selector) => {
            const r = el.querySelector(selector).getBoundingClientRect();
            return r.top + r.height / 2;
          };
          return (
            Math.abs(midpoint(".mealKcal") - midpoint(".addFood")) <= 1 &&
            el.scrollWidth <= el.clientWidth + 1
          );
        }),
      ),
    );
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".mealToggle").first().click();
  await btn("Предыдущий день");
  await btn("Добавить");
  await btn("Вручную");
  await page.locator(".manual [name=text]").fill("Рис");
  for (const k of ["grams", "protein", "fat", "carbs", "kcal"])
    await page.locator(".manual [name=" + k + "]").fill("10");
  await btn("Сохранить");
  await page.getByText("Рис", { exact: true }).waitFor();
  await btn("Следующий день");
  assert.equal(await page.locator(".meal .foodRow").count(), 3);
  await page.locator(".mealToggle").first().click();
  assert.equal(await page.locator(".meal .foodRow").count(), 0);
  await page.route("**/api/food?*", (r) =>
    r.fulfill({
      json: {
        items: [
          {
            text: "Гречка · Тест",
            grams: 100,
            kcal: 100,
            protein: 5,
            fat: 1,
            carbs: 20,
          },
        ],
      },
    }),
  );
  await btn("Добавить");
  await page.getByLabel("Название или бренд").fill("Гречка");
  await btn("Найти");
  await page.locator(".result").click();
  await page.getByLabel("Вес порции").fill("180");
  await page.getByText(/180 ккал/).waitFor();
  await btn("Сохранить порцию");
  await btn("Добавить");
  await btn("Сканер");
  // Synthetic EAN-13 label, 4006381333931
  const png = await page.evaluate(() => {
    const L = [
      "0001101",
      "0011001",
      "0010011",
      "0111101",
      "0100011",
      "0110001",
      "0101111",
      "0111011",
      "0110111",
      "0001011",
    ];
    const inv = (t) => [...t].map((x) => (x === "0" ? "1" : "0")).join("");
    const bits =
      "101" +
      [..."006381"]
        .map((c, j) =>
          "LGLLGG"[j] === "L" ? L[c] : [...inv(L[c])].reverse().join(""),
        )
        .join("") +
      "01010" +
      [..."333931"].map((c) => inv(L[c])).join("") +
      "101";
    const canvas = document.createElement("canvas");
    canvas.width = 520;
    canvas.height = 230;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 520, 230);
    ctx.fillStyle = "black";
    [...bits].forEach((bit, i) => {
      if (bit === "1") ctx.fillRect(60 + 4 * i, 12, 4, 200);
    });
    return canvas.toDataURL().split(",")[1];
  });
  const request = page.waitForRequest("**/api/food?barcode=4006381333931", {
    timeout: 6000,
  });
  await page.locator(".lookup input[type=file]").setInputFiles({
    name: "barcode.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  });
  await request;
  await page.getByText("Сохранить порцию").waitFor();
  await page.getByLabel("Штрихкод").fill("3017620422003");
  await btn("Найти");
  await btn("Сохранить порцию");
  await btn("Главная");
  await page.locator(".week .completed").waitFor();
  await btn("Настройки");
  const download = page.waitForEvent("download");
  await click("Экспорт JSON");
  const file = await (await download).path();
  await page.locator("[type=file]").setInputFiles(file);
  await page.waitForSelector(".shade", { state: "hidden" });
  assert.equal(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("strength.v1.local")).weights.at(-1)
          .value,
    ),
    70.5,
  );
  for (const width of [320, 375, 430]) {
    await page.setViewportSize({ width, height: 800 });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  for (const name of ["Тренировки", "Питание", "Профиль", "Главная"]) {
    await btn(name);
    for (const width of [320, 390, 430]) {
      await page.setViewportSize({ width, height: 780 });
      assert(
        await page.evaluate(() => {
          const main = document.querySelector("main");
          main.scrollTop = main.scrollHeight;
          return (
            main.scrollWidth <= main.clientWidth + 1 &&
            main.getBoundingClientRect().bottom <=
              document.querySelector("nav").getBoundingClientRect().top
          );
        }),
        name + " " + width,
      );
    }
    if (name === "Профиль") {
      await btn("Галерея фотоотчётов");
      await page.locator(".strip img").nth(2).waitFor();
      assert.equal(
        await page.locator(".stage img").getAttribute("src"),
        savedAvatar,
      );
      await page.locator(".inBody summary").waitFor();
    }
  }
  await page.evaluate(() => {
    const id = "strength.v1.local",
      v = JSON.parse(localStorage.getItem(id));
    v.history = [];
    v.weights = [];
    v.weights.unshift(
      { day: "2026-12-27", value: 69 },
      { day: "2026-12-28", value: 72 },
      { day: "2026-12-29", value: 70.5 },
    );
    localStorage.setItem(id, JSON.stringify(v));
  });
  await page.reload();
  await page.locator(".weightChart circle").nth(2).waitFor();
  assert((await page.locator(".weightChart").boundingBox()).width > 100);
  await page
    .locator(".weightWidget")
    .screenshot({ path: "node_modules/weight.png" });
  await btn("Профиль");
  await page.locator("#weights").scrollIntoViewIfNeeded();
  await page.screenshot({ path: "node_modules/bottom.png" });
  await btn("Все замеры");
  await page.locator(".historyItem").nth(2).waitFor();
  await page.screenshot({ path: "node_modules/weightSheet.png" });
  await btn("Закрыть");
  await btn("Главная");

  for (const width of [320, 375, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    const bounds = await page.locator(".hero").evaluate((card) => {
      const box = (sel) => card.querySelector(sel).getBoundingClientRect();
      return [
        box(".anatomy").width,
        box(".anatomy").left - box(".planName button").right,
        box(".moves").top - box(".anatomy").bottom,
      ];
    });
    console.log(width, bounds);
    assert(bounds[0] > 125 && bounds[1] >= 0 && bounds[2] > -8);
    if (width === 320)
      await page.screenshot({ path: "node_modules/small.png" });
  }
  console.log("OK");
} finally {
  await browser.close();
}
