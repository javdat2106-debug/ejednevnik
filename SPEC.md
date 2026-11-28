# SPEC — Техническая спецификация

## 1. Модель данных (`src/lib/schema.ts`, Zod)

Корневой объект `AppData` с `schemaVersion` (сейчас `1`).

| Сущность           | Поля                                                                                                                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| settings           | theme (`light`/`dark`/`classic`), fontSize (`sm`/`md`/`lg`), lang, spiritEnabled, healthEnabled, dashboard (порядок + видимость блоков), rates (курсы к базовой валюте), baseCurrency, setupDone |
| mission            | who, becoming, purpose, legacy, principles                                                                                                                                                       |
| values             | id, name, rank                                                                                                                                                                                   |
| areas              | id, name, color, emoji (редактируемые)                                                                                                                                                           |
| wheel              | id, date, scores{areaId→1..10} (история)                                                                                                                                                         |
| goals              | id, title, description, reason, areaId, horizon, deadline, measurable, milestones[], resources, obstacles, progress 0..100, nextAction, parentId, status                                         |
| tasks              | id, title, description, date, time, duration, important, urgent, goalId, projectId, subtasks[], assignee, repeat, status, comments[], doneAt                                                     |
| days[date]         | morning{state, energy, intention, mainGoal, top3[3], gratitude, quality}, evening{done, advanced, undone, why, mistakes, learned, gratitude, improve, rating}, notes, blocks[]                   |
| reviews[key]       | `week:YYYY-MM-DD`, `month:YYYY-MM`, `quarter:YYYY-Qn`, `year:YYYY` → goal, results[3], projects, meetings, analysis, conclusions, nextPlan, priorities                                           |
| habits / habitLogs | habit{id,name,kind daily/weekly, days[0-6], timesPerWeek, archived}; log{habitId,date}                                                                                                           |
| spirit             | goals, daily[date]{prayers[5], quranPages, zikr, names[], gratitude, goodDeeds, character, selfControl, reflection}, learnedNames[]                                                              |
| health             | id, date, weight, systolic, diastolic, sugar, sleep, steps, distance, activity, food, feeling, meds                                                                                              |
| projects           | id, name, description, goal, budget, currency, start, end, stages[], people, tasks[{status todo/doing/done}], risks[], links[], nextAction, status                                               |
| finance            | transactions, debts, planned, goals, budgets                                                                                                                                                     |
| ideas              | id, text, kind, tags[], createdAt, converted                                                                                                                                                     |

## 2. Бизнес-правила

- **Квадрант** = f(important, urgent): A=важно+срочно, B=важно+несрочно, C=срочно+неважно, D=остальное. Перемещение в квадрант меняет флаги.
- **Прогресс цели**: если есть этапы — доля выполненных; иначе ручной процент. Прогресс родителя без своих этапов — среднее дочерних.
- **Цепочка цели**: `goalChain(taskGoalId)` поднимается по `parentId` до корня.
- **Привычки**: запланированный день = daily, либо день недели ∈ days; weekly — `timesPerWeek` за неделю. Серия — подряд идущие выполненные запланированные дни. Процент = выполнено / запланировано за период.
- **Финансы**: суммы разных валют НЕ суммируются. Итоги по каждой валюте. Конвертированный итог показывается только если для всех присутствующих валют задан явный курс.
- **Перенос задач**: вечером список незавершённых, пользователь подтверждает → дата +1 день.
- **Задачи D**: никогда не удаляются автоматически; кнопка «Очистить D» требует подтверждения.
- **Доля времени B**: сумма `duration` невыполненных+выполненных задач квадранта B / сумма всех за период.

## 3. Хранение

IndexedDB `strategy-diary` / store `kv` / key `appdata`. Запись с debounce 300 мс. Fallback на localStorage при недоступности IDB. Миграции `migrate(raw)` по `schemaVersion`.

## 4. Резервные копии

JSON: `{app:"strategy-diary", schemaVersion, exportedAt, data}`. Импорт: JSON.parse → проверка app/версии → Zod-валидация → подтверждение → замена. CSV: задачи, привычки, финансы, здоровье.

## 5. Маршруты

`/` Dashboard · `/setup` мастер · `/goals` · `/tasks` · `/day` · `/week` · `/review` · `/habits` · `/spirit` · `/health` · `/projects` · `/finance` · `/ideas` · `/settings` · `/print`.

## 6. Критерии приёмки

См. TASKS.md и TEST_PLAN.md. Каждая функция из PRD §3 имеет работающий UI и автотест.
