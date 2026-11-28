import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const errors = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page }) => {
  const list: string[] = [];
  errors.set(page, list);
  page.on("pageerror", (e) => list.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") list.push(`console: ${m.text()}`);
  });
});
test.afterEach(async ({ page }) => {
  expect(errors.get(page), "ошибки в консоли браузера").toEqual([]);
});

const alertOf = (page: Page) => page.locator("p[role=alert]");
async function skipSetup(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Пропустить" }).click();
  await expect(page.getByTestId("welcome")).toHaveCount(0);
}
async function persisted(page: Page) {
  await page.waitForTimeout(600); // debounce автосохранения
}
async function addTask(page: Page, title: string) {
  await page.goto("/tasks/");
  await page.getByLabel("Название новой задачи").fill(title);
  await page.getByRole("button", { name: "Добавить", exact: true }).click();
  await persisted(page);
}
const row = (page: Page, title: string) => page.getByTestId("matrix-task").filter({ hasText: title });

test("1. первый запуск: приветствие и предложение настройки", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("welcome")).toBeVisible();
  await expect(page.getByRole("link", { name: "Начать настройку" })).toBeVisible();
});

test("2–3. мастер настройки и создание жизненной цели", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Начать настройку" }).click();
  await expect(page.getByRole("heading", { name: "Первоначальная настройка" })).toBeVisible();
  await page.getByLabel("Ради чего я живу? (моя миссия)").fill("Жить осознанно и приносить пользу");
  await page.getByRole("button", { name: "Далее →" }).click();
  for (const v of ["Честность", "Семья", "Вера"]) {
    await page.getByLabel("Новая ценность").fill(v);
    await page.getByRole("button", { name: "Добавить" }).click();
  }
  await page.getByRole("button", { name: "Выше: Вера" }).click();
  await expect(page.getByTestId("value-item").nth(1)).toContainText("Вера");
  await page.getByRole("button", { name: "Далее →" }).click();
  await expect(page.getByTestId("area-item")).toHaveCount(10);
  await page.getByLabel("Новое направление").fill("Творчество");
  await page.getByRole("button", { name: "Добавить" }).click();
  await expect(page.getByTestId("area-item")).toHaveCount(11);
  await page.getByRole("button", { name: "Далее →" }).click();
  await page.getByLabel("Оценка: Духовность и вера").fill("8");
  await page.getByRole("button", { name: "Сохранить оценку" }).click();
  await expect(page.getByText("Сохранено ✓")).toBeVisible();
  await page.getByRole("button", { name: "Далее →" }).click();
  await page.getByRole("button", { name: "+ Глобальная цель" }).click();
  await page.getByLabel("Название (конкретно, SMART)").fill("Построить устойчивый бизнес");
  await page.getByLabel("Измеримый результат").fill("Доход 5000 USD в месяц");
  await page.getByRole("button", { name: "Сохранить цель" }).click();
  await expect(page.getByText("Построить устойчивый бизнес")).toBeVisible();
  await page.getByRole("button", { name: "Завершить настройку" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText("Миссия: Жить осознанно")).toBeVisible();
  await persisted(page);
  await page.goto("/goals/");
  await expect(page.getByTestId("goal-node")).toContainText("Построить устойчивый бизнес");
});

test("4–7. задача → квадрант → перемещение (кнопки и DnD) → выполнено; связь с целью", async ({ page }) => {
  await skipSetup(page);
  await page.goto("/goals/");
  await page.getByRole("button", { name: "+ Новая цель" }).click();
  await page.getByLabel("Название (конкретно, SMART)").fill("Глобальная: здоровье");
  await page.getByRole("button", { name: "Сохранить цель" }).click();
  await persisted(page);
  await addTask(page, "Пробежка");
  await expect(page.getByTestId("quadrant-B")).toContainText("Пробежка");
  // редактирование: срочно + связь с целью
  await row(page, "Пробежка").getByRole("button", { name: "Пробежка", exact: true }).click();
  await page.getByRole("checkbox", { name: "Срочно" }).check();
  await expect(page.getByTestId("quadrant-badge")).toContainText("Квадрант A");
  await page.getByLabel("Цель задачи").selectOption({ label: "Глобальная: здоровье" });
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(page.getByTestId("quadrant-A")).toContainText("Пробежка");
  await expect(page.getByTestId("quadrant-A")).toContainText("Глобальная: здоровье");
  // кнопки
  await page.getByRole("button", { name: "Переместить «Пробежка» в квадрант C" }).click();
  await expect(page.getByTestId("quadrant-C")).toContainText("Пробежка");
  // drag and drop
  await row(page, "Пробежка").dragTo(page.getByTestId("quadrant-D"));
  await expect(page.getByTestId("quadrant-D")).toContainText("Пробежка");
  // выполнено
  await page.getByLabel("Выполнено: Пробежка").check();
  await expect(page.getByLabel("Выполнено: Пробежка")).toBeChecked();
  await page.goto("/");
  await expect(page.getByTestId("day-progress")).toContainText("1 из 1 задач (100%)");
});

test("D не удаляется без подтверждения", async ({ page }) => {
  await skipSetup(page);
  await addTask(page, "Мусор");
  await page.getByRole("button", { name: "Переместить «Мусор» в квадрант D" }).click();
  await page.getByRole("button", { name: /Очистить квадрант D/ }).click();
  await page.getByRole("button", { name: "Отмена" }).click();
  await expect(page.getByTestId("quadrant-D")).toContainText("Мусор");
  await page.getByRole("button", { name: /Очистить квадрант D/ }).click();
  await page.getByRole("button", { name: "Да, удалить все" }).click();
  await expect(page.getByTestId("quadrant-D")).not.toContainText("Мусор");
});

test("8 и 12. вечерний анализ и перенос незавершённой задачи на завтра", async ({ page }) => {
  await skipSetup(page);
  await addTask(page, "Позвонить клиенту");
  await page.goto("/day/");
  await page.getByRole("tab", { name: /Вечер/ }).click();
  await page.getByLabel("Чему научился?").fill("Планировать заранее");
  await page.getByRole("radio", { name: "Оценка дня: 8" }).click();
  await page.getByRole("button", { name: "Завершить день" }).click();
  await expect(page.getByText("День завершён ✓")).toBeVisible();
  await page.getByLabel("Перенести: Позвонить клиенту").check();
  await page.getByRole("button", { name: /Перенести на завтра/ }).click();
  await page.getByRole("button", { name: "Перенести", exact: true }).click();
  await expect(page.getByText("Перенесено задач: 1")).toBeVisible();
  await persisted(page);
  await page.reload();
  await page.getByRole("tab", { name: /Вечер/ }).click();
  await expect(page.getByLabel("Чему научился?")).toHaveValue("Планировать заранее");
  await page.getByRole("tab", { name: /План/ }).click();
  await page.getByRole("button", { name: "Следующий период" }).click();
  await expect(page.getByTestId("quadrant-B")).toContainText("Позвонить клиенту");
});

test("утренний ритуал и тайм-блоки", async ({ page }) => {
  await skipSetup(page);
  await page.goto("/day/");
  await page.getByRole("tab", { name: /Утро/ }).click();
  await page.getByLabel("Главная цель дня").fill("Закрыть сделку");
  await page.getByRole("radio", { name: "Энергия: 7" }).click();
  await page.getByRole("tab", { name: /План/ }).click();
  await expect(page.getByText("⭐ Закрыть сделку")).toBeVisible();
  await page.getByLabel("Название блока").fill("Глубокая работа");
  await page.getByRole("button", { name: "Добавить блок" }).click();
  await expect(page.getByTestId("blocks")).toContainText("09:00–10:00");
  await page.getByLabel("Конец блока").fill("08:00");
  await page.getByLabel("Название блока").fill("Ошибка");
  await page.getByRole("button", { name: "Добавить блок" }).click();
  await expect(alertOf(page)).toContainText("Конец должен быть позже начала");
});

test("9. привычки: создание, отметка, серия", async ({ page }) => {
  await skipSetup(page);
  await page.goto("/habits/");
  await page.getByRole("button", { name: "+ Привычка" }).click();
  await page.getByLabel("Название").fill("Чтение");
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  const card = page.getByTestId("habit-card").filter({ hasText: "Чтение" });
  await expect(card).toBeVisible();
  const today = new Date();
  const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  await card.getByLabel(`Чтение: ${iso}`).check();
  await expect(card.getByTestId("habit-stats")).toContainText("Серия: 1");
  await persisted(page);
  await page.reload();
  await expect(page.getByTestId("habit-card").getByLabel(`Чтение: ${iso}`)).toBeChecked();
});

test("привычку без названия сохранить нельзя", async ({ page }) => {
  await skipSetup(page);
  await page.goto("/habits/");
  await page.getByRole("button", { name: "+ Привычка" }).click();
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(alertOf(page)).toContainText("Введите название привычки");
});

test("10. бизнес-проект: создание и представления", async ({ page }) => {
  await skipSetup(page);
  await page.goto("/projects/");
  await page.getByRole("button", { name: "+ Проект" }).click();
  await page.getByLabel("Название", { exact: true }).fill("Запуск магазина");
  await page.getByLabel("Бюджет").fill("5000");
  await page.getByLabel("Новая задача проекта").fill("Найти поставщика");
  await page.getByRole("button", { name: "+ Задача" }).click();
  await page.getByLabel("Новый риск").fill("Срыв поставок");
  await page.getByRole("button", { name: "+ Риск" }).click();
  await page.getByRole("button", { name: "Сохранить проект" }).click();
  await expect(page.getByTestId("project-card")).toContainText("Запуск магазина");
  await page.getByRole("tab", { name: "Канбан" }).click();
  await expect(page.getByTestId("kanban")).toContainText("Найти поставщика");
  await page.getByRole("button", { name: "Найти поставщика: Готово" }).click();
  await page.getByRole("tab", { name: "Список" }).click();
  await expect(page.getByTestId("project-card")).toContainText("100%");
  await page.getByRole("tab", { name: "Календарь" }).click();
  await page.getByRole("tab", { name: "Таймлайн" }).click();
  await page.getByRole("tab", { name: "Аналитика" }).click();
  await expect(page.getByTestId("proj-analytics")).toContainText("Всего проектов: 1");
});

test("11. финансы: запись, раздельные валюты, валидация", async ({ page }) => {
  await skipSetup(page);
  await page.goto("/finance/");
  await page.getByLabel("Сумма", { exact: true }).fill("-5");
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(alertOf(page)).toContainText("Сумма должна быть больше нуля");
  await page.getByLabel("Сумма", { exact: true }).fill("50000");
  await page.getByLabel("Категория", { exact: true }).fill("Еда");
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(page.getByTestId("tx-list")).toContainText("Еда");
  await page.getByLabel("Тип операции").selectOption("income");
  await page.getByLabel("Валюта", { exact: true }).selectOption("USD");
  await page.getByLabel("Сумма", { exact: true }).fill("300");
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  const sum = page.getByTestId("fin-summary");
  await expect(sum).toContainText("300");
  await expect(sum).toContainText("USD");
  await expect(sum).toContainText("UZS");
  await expect(sum).toContainText("Итог в базовой валюте не показан");
  await persisted(page);
  await page.reload();
  await expect(page.getByTestId("tx-list")).toContainText("Еда");
});

test("13. сохранность данных после перезагрузки (миссия, идея, настройки)", async ({ page }) => {
  await skipSetup(page);
  await page.goto("/ideas/");
  await page.getByPlaceholder("Что пришло в голову?").fill("Открыть кофейню #бизнес");
  await page.getByLabel("Теги").fill("бизнес, кофе");
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(page.getByTestId("idea-card")).toContainText("кофейню");
  await persisted(page);
  await page.reload();
  await expect(page.getByTestId("idea-card")).toContainText("кофейню");
  await page.getByLabel("Поиск").fill("нет такого");
  await expect(page.getByText("Ничего не найдено")).toBeVisible();
  await page.getByLabel("Поиск").fill("кофейн");
  await page.getByRole("button", { name: "→ Задача" }).click();
  await expect(page.getByRole("status")).toContainText("Задача создана");
  await persisted(page);
  await page.goto("/tasks/");
  await expect(page.getByTestId("quadrant-B")).toContainText("Открыть кофейню");
});

test("14. экспорт и импорт резервной копии, некорректный файл", async ({ page }, info) => {
  // ASCII-пути: Playwright в части окружений не загружает файлы с кириллицей в имени
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `sd-${info.workerIndex}-`));
  info.outputPath = (n: string) => path.join(tmp, n);
  await skipSetup(page);
  await addTask(page, "Задача для бэкапа");
  await persisted(page);
  await page.goto("/settings/");
  const [dl] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Экспорт JSON" }).click(),
  ]);
  const file = info.outputPath("backup.json");
  await dl.saveAs(file);
  const json = JSON.parse(fs.readFileSync(file, "utf8"));
  expect(json.app).toBe("strategy-diary");
  expect(json.data.tasks[0].title).toBe("Задача для бэкапа");
  // CSV
  const [csv] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "CSV: задачи" }).click(),
  ]);
  const csvFile = info.outputPath("tasks.csv");
  await csv.saveAs(csvFile);
  expect(fs.readFileSync(csvFile, "utf8")).toContain("Задача для бэкапа");
  // удалить всё
  await page.getByRole("button", { name: "Удалить все данные…" }).click();
  await page.getByRole("button", { name: "Да, удалить всё" }).click();
  await expect(page.getByText("Данные удалены")).toBeVisible();
  await page.goto("/tasks/");
  await expect(page.getByTestId("matrix")).not.toContainText("Задача для бэкапа");
  // импорт
  await page.goto("/settings/");
  await page.getByLabel("Файл резервной копии").setInputFiles(file);
  await page.getByRole("button", { name: "Заменить данные" }).click();
  await expect(page.getByText("Данные восстановлены")).toBeVisible();
  await persisted(page);
  await page.goto("/tasks/");
  await expect(page.getByTestId("matrix")).toContainText("Задача для бэкапа");
  // некорректные файлы
  const bad = info.outputPath("bad.json");
  fs.writeFileSync(bad, "{не json");
  await page.goto("/settings/");
  await page.getByLabel("Файл резервной копии").setInputFiles(bad);
  await expect(alertOf(page)).toContainText("не является корректным JSON");
  const foreign = info.outputPath("foreign.json");
  fs.writeFileSync(foreign, JSON.stringify({ hello: "world" }));
  await page.getByLabel("Файл резервной копии").setInputFiles(foreign);
  await expect(alertOf(page)).toContainText("не резервная копия");
  const corrupt = info.outputPath("corrupt.json");
  fs.writeFileSync(
    corrupt,
    JSON.stringify({
      app: "strategy-diary",
      schemaVersion: 1,
      exportedAt: "x",
      data: { tasks: [{ id: "1", title: "" }] },
    }),
  );
  await page.getByLabel("Файл резервной копии").setInputFiles(corrupt);
  await expect(alertOf(page)).toContainText("Данные повреждены");
});

test("15. переключение темы и размера шрифта (с сохранением)", async ({ page }) => {
  await skipSetup(page);
  await page.goto("/settings/");
  await page.getByLabel("Тема").selectOption("dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByLabel("Тема").selectOption("classic");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "classic");
  await page.getByLabel("Размер шрифта").selectOption("lg");
  await expect(page.locator("html")).toHaveAttribute("data-font", "lg");
  await persisted(page);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "classic");
  await expect(page.locator("html")).toHaveAttribute("data-font", "lg");
});

test("настройка блоков Dashboard и отключение духовного раздела", async ({ page }) => {
  await skipSetup(page);
  await expect(page.getByRole("heading", { name: "Привычки сегодня (0/0)" })).toBeVisible();
  await page.goto("/settings/");
  await page.getByLabel("Показывать: Привычки").uncheck();
  await page.getByLabel("Показывать «Духовный дневник»").uncheck();
  await expect(
    page.getByRole("navigation", { name: "Основная навигация" }).getByRole("link", { name: "Духовность" }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "Главная" }).first().click();
  await expect(page.getByRole("heading", { name: /Привычки сегодня/ })).toHaveCount(0);
});

test("духовный дневник, здоровье, цели недели", async ({ page }) => {
  await skipSetup(page);
  await page.goto("/spirit/");
  await page.getByLabel("Выучено: Ар-Рахман").check();
  await expect(page.getByTestId("names-count")).toContainText("Выучено: 1 из 99");
  await page.goto("/health/");
  await page.getByRole("button", { name: "Сохранить запись" }).click();
  await expect(alertOf(page)).toContainText("хотя бы один показатель");
  await page.getByLabel("Вес, кг").fill("80.5");
  await page.getByRole("button", { name: "Сохранить запись" }).click();
  await expect(page.getByTestId("health-table")).toContainText("80.5");
  await page.goto("/week/");
  await page.getByLabel("Главная цель недели").fill("Запустить MVP");
  await persisted(page);
  await page.reload();
  await expect(page.getByLabel("Главная цель недели")).toHaveValue("Запустить MVP");
});

test("16. мобильный интерфейс", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await skipSetup(page);
  await expect(page.getByRole("navigation", { name: "Основная навигация" })).toBeHidden();
  const mobileNav = page.getByRole("navigation", { name: "Мобильная навигация" });
  await expect(mobileNav).toBeVisible();
  await mobileNav.getByRole("button", { name: /Ещё/ }).click();
  await page.getByRole("menuitem", { name: /Финансы/ }).click();
  await expect(page).toHaveURL(/finance/);
  await mobileNav.getByRole("link", { name: /Матрица/ }).click();
  await page.getByLabel("Название новой задачи").fill("Мобильная задача");
  await page.getByRole("button", { name: "Добавить", exact: true }).click();
  await expect(page.getByTestId("quadrant-B")).toContainText("Мобильная задача");
  await page.getByRole("button", { name: "Переместить «Мобильная задача» в квадрант A" }).click();
  await expect(page.getByTestId("quadrant-A")).toContainText("Мобильная задача");
});

const sizes = [
  [360, 800],
  [390, 844],
  [768, 1024],
  [1440, 900],
  [1920, 1080],
] as const;
const pages = [
  "/",
  "/day/",
  "/tasks/",
  "/week/",
  "/review/",
  "/goals/",
  "/habits/",
  "/spirit/",
  "/health/",
  "/projects/",
  "/finance/",
  "/ideas/",
  "/settings/",
  "/setup/",
  "/print/",
];
for (const [w, h] of sizes) {
  test(`адаптивность ${w}×${h}: нет горизонтальной прокрутки`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await skipSetup(page);
    for (const p of pages) {
      await page.goto(p);
      await expect(page.locator("main")).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `горизонтальный скролл на ${p}`).toBeLessThanOrEqual(1);
    }
    if (w === 1440) await page.screenshot({ path: `test-results/screens-${w}.png`, fullPage: false });
  });
}

test("17. некорректные данные: пустые формы", async ({ page }) => {
  await skipSetup(page);
  await page.goto("/tasks/");
  await page.getByRole("button", { name: "Добавить", exact: true }).click();
  await expect(alertOf(page)).toContainText("Введите название задачи");
  await page.goto("/goals/");
  await page.getByRole("button", { name: "+ Новая цель" }).click();
  await page.getByRole("button", { name: "Сохранить цель" }).click();
  await expect(alertOf(page)).toContainText("Введите название цели");
  await page.goto("/projects/");
  await page.getByRole("button", { name: "+ Проект" }).click();
  await page.getByRole("button", { name: "Сохранить проект" }).click();
  await expect(alertOf(page)).toContainText("Введите название проекта");
  await page.goto("/ideas/");
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(alertOf(page)).toContainText("Введите текст");
});

test("доступность: навигация с клавиатуры, модалка по Esc, имена у кнопок", async ({ page }) => {
  await skipSetup(page);
  await page.goto("/goals/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "К содержимому" })).toBeFocused();
  await page.getByRole("button", { name: "+ Новая цель" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  for (const p of pages) {
    await page.goto(p);
    const unnamed = await page.evaluate(() => {
      const bad: string[] = [];
      document.querySelectorAll("button, a[href], input, select, textarea").forEach((el) => {
        const e = el as HTMLInputElement;
        if (e.type === "hidden") return;
        const name =
          el.getAttribute("aria-label") ||
          el.textContent?.trim() ||
          e.labels?.[0]?.textContent?.trim() ||
          el.getAttribute("title") ||
          el.getAttribute("placeholder");
        if (!name) bad.push(el.outerHTML.slice(0, 100));
      });
      return bad;
    });
    expect(unnamed, `элементы без доступного имени на ${p}`).toEqual([]);
  }
});
