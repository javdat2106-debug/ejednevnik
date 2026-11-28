"use client";
import Link from "next/link";
import { useState } from "react";
import { useData, update, store } from "@/lib/store";
import { CURRENCIES, DASHBOARD_BLOCKS, emptyData, type AppData } from "@/lib/schema";
import { exportBackup, parseBackup, CSV_EXPORTS } from "@/lib/domain/backup";
import { download } from "@/lib/download";
import { clearAll } from "@/lib/storage";
import { today } from "@/lib/domain/dates";
import { Button, Card, ConfirmModal, Field, Input, PageTitle, Select } from "@/components/ui";
import { AreasEditor } from "@/components/AreasEditor";
import { WheelEditor, WheelHistory } from "@/components/Wheel";

const BLOCK_LABEL: Record<(typeof DASHBOARD_BLOCKS)[number], string> = {
  mainGoal: "Главная цель дня",
  top3: "Три приоритетные задачи",
  matrix: "Матрица Эйзенхауэра",
  schedule: "Расписание дня",
  progress: "Прогресс задач",
  goals: "Прогресс целей",
  habits: "Привычки",
  events: "Ближайшие события",
  projects: "Активные проекты",
  quick: "Быстрое добавление",
};

export default function SettingsPage() {
  const d = useData();
  const s = d.settings;
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState<AppData | null>(null);
  const [reset, setReset] = useState(false);
  const setS = <K extends keyof typeof s>(k: K, v: (typeof s)[K]) => update((x) => void (x.settings[k] = v));
  const move = (i: number, dir: -1 | 1) =>
    update((x) => {
      const j = i + dir;
      const a = x.settings.dashboard;
      if (j < 0 || j >= a.length) return;
      [a[i], a[j]] = [a[j], a[i]];
    });

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    const text = await f.text();
    const r = parseBackup(text);
    if (!r.ok) return setMsg({ ok: false, text: r.error });
    setMsg(null);
    setPending(r.data);
  };

  return (
    <>
      <PageTitle title="Настройки" />
      <div className="grid gap-4">
        <Card>
          <h2 className="font-semibold mb-2">Внешний вид</h2>
          <div className="grid sm:grid-cols-3 gap-3">
            <Field label="Тема">
              <Select value={s.theme} onChange={(e) => setS("theme", e.target.value as typeof s.theme)}>
                <option value="light">Светлая</option>
                <option value="dark">Тёмная</option>
                <option value="classic">Классическая (бумага)</option>
              </Select>
            </Field>
            <Field label="Размер шрифта">
              <Select
                value={s.fontSize}
                onChange={(e) => setS("fontSize", e.target.value as typeof s.fontSize)}
              >
                <option value="sm">Мелкий</option>
                <option value="md">Обычный</option>
                <option value="lg">Крупный</option>
              </Select>
            </Field>
            <Field label="Язык" hint="Узбекский, английский и турецкий — в разработке">
              <Select value={s.lang} onChange={(e) => setS("lang", e.target.value as typeof s.lang)}>
                <option value="ru">Русский</option>
                <option value="uz" disabled>
                  Oʻzbekcha (скоро)
                </option>
                <option value="en" disabled>
                  English (soon)
                </option>
                <option value="tr" disabled>
                  Türkçe (yakında)
                </option>
              </Select>
            </Field>
          </div>
          <label className="flex gap-2 items-center mb-2">
            <input
              type="checkbox"
              className="size-5"
              checked={s.spiritEnabled}
              onChange={(e) => setS("spiritEnabled", e.target.checked)}
            />{" "}
            Показывать «Духовный дневник»
          </label>
          <label className="flex gap-2 items-center">
            <input
              type="checkbox"
              className="size-5"
              checked={s.healthEnabled}
              onChange={(e) => setS("healthEnabled", e.target.checked)}
            />{" "}
            Показывать «Дневник здоровья»
          </label>
        </Card>

        <Card>
          <h2 className="font-semibold mb-2">Блоки главной страницы</h2>
          {s.dashboard.map((b, i) => (
            <div key={b.key} className="flex gap-2 items-center mb-1">
              <input
                type="checkbox"
                className="size-5"
                checked={b.visible}
                aria-label={`Показывать: ${BLOCK_LABEL[b.key]}`}
                onChange={() =>
                  update((x) => void (x.settings.dashboard[i].visible = !x.settings.dashboard[i].visible))
                }
              />
              <span className="flex-1">{BLOCK_LABEL[b.key]}</span>
              <Button
                size="sm"
                aria-label={`Выше: ${BLOCK_LABEL[b.key]}`}
                disabled={i === 0}
                onClick={() => move(i, -1)}
              >
                ↑
              </Button>
              <Button
                size="sm"
                aria-label={`Ниже: ${BLOCK_LABEL[b.key]}`}
                disabled={i === s.dashboard.length - 1}
                onClick={() => move(i, 1)}
              >
                ↓
              </Button>
            </div>
          ))}
        </Card>

        <Card>
          <h2 className="font-semibold mb-2">Валюты и курсы</h2>
          <p className="text-sm mb-2" style={{ color: "var(--muted)" }}>
            Курс — сколько базовой валюты в 1 единице. Без курса суммы в разных валютах не объединяются.
          </p>
          <Field label="Базовая валюта">
            <Select
              value={s.baseCurrency}
              onChange={(e) => setS("baseCurrency", e.target.value as typeof s.baseCurrency)}
            >
              {CURRENCIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </Field>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {CURRENCIES.filter((c) => c !== s.baseCurrency).map((c) => (
              <Field key={c} label={`1 ${c} = ? ${s.baseCurrency}`}>
                <Input
                  type="number"
                  min={0}
                  step="any"
                  value={s.rates[c] ?? ""}
                  onChange={(e) =>
                    update((x) => {
                      const v = Number(e.target.value);
                      if (v > 0) x.settings.rates[c] = v;
                      else delete x.settings.rates[c];
                    })
                  }
                />
              </Field>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="font-semibold mb-2">Миссия, цели и баланс</h2>
          <div className="flex gap-2 flex-wrap mb-3">
            <Link className="btn" href="/setup/">
              Пройти мастер настройки заново
            </Link>
            <Link className="btn" href="/goals/">
              Пересмотреть цели
            </Link>
          </div>
          <h3 className="font-medium mb-1">Направления жизни</h3>
          <AreasEditor />
        </Card>
        <Card>
          <h2 className="font-semibold mb-2">Колесо жизненного баланса</h2>
          <WheelEditor />
        </Card>
        <WheelHistory />

        <Card>
          <h2 className="font-semibold mb-2">Данные и резервные копии</h2>
          <p className="text-sm mb-3" style={{ color: "var(--muted)" }}>
            Все данные хранятся только в этом браузере (IndexedDB). Регулярно делайте резервную копию.
          </p>
          <div className="flex flex-wrap gap-2 mb-3">
            <Button
              variant="primary"
              onClick={() => {
                download(`strategy-diary-${today()}.backup.json`, exportBackup(d));
                setMsg({ ok: true, text: "Резервная копия сохранена" });
              }}
            >
              Экспорт JSON
            </Button>
            {Object.keys(CSV_EXPORTS).map((k) => (
              <Button
                key={k}
                onClick={() => download(`strategy-diary-${k}-${today()}.csv`, CSV_EXPORTS[k](d), "text/csv")}
              >
                CSV:{" "}
                {
                  (
                    {
                      tasks: "задачи",
                      finance: "финансы",
                      health: "здоровье",
                      habits: "привычки",
                      goals: "цели",
                    } as Record<string, string>
                  )[k]
                }
              </Button>
            ))}
            <Link className="btn" href="/print/">
              🖨 Печатная версия
            </Link>
          </div>
          <Field label="Импорт резервной копии (JSON)">
            <input
              type="file"
              accept="application/json,.json"
              aria-label="Файл резервной копии"
              onChange={(e) => {
                void onFile(e.target.files?.[0]);
                e.target.value = "";
              }}
              className="inp"
            />
          </Field>
          {msg && (
            <p
              role={msg.ok ? "status" : "alert"}
              className="text-sm"
              style={{ color: msg.ok ? "var(--ok)" : "var(--danger)" }}
            >
              {msg.text}
            </p>
          )}
          <hr className="my-3" style={{ borderColor: "var(--border)" }} />
          <Button variant="danger" onClick={() => setReset(true)}>
            Удалить все данные…
          </Button>
        </Card>
        <Card>
          <h2 className="font-semibold mb-1">О приложении</h2>
          <p className="text-sm">
            «Стратегия жизни» v0.1.0. ИИ-помощник и облачная синхронизация — в планах; без вашего разрешения
            данные никуда не отправляются.
          </p>
        </Card>
      </div>
      {pending && (
        <ConfirmModal
          yesLabel="Заменить данные"
          message={`Файл корректен: целей ${pending.goals.length}, задач ${pending.tasks.length}, привычек ${pending.habits.length}. Текущие данные будут заменены. Продолжить? (Рекомендуем сначала сделать экспорт.)`}
          onNo={() => setPending(null)}
          onYes={() => {
            store.replace(pending);
            setPending(null);
            setMsg({ ok: true, text: "Данные восстановлены из резервной копии" });
          }}
        />
      )}
      {reset && (
        <ConfirmModal
          yesLabel="Да, удалить всё"
          message="Будут удалены ВСЕ данные ежедневника без возможности восстановления. Сначала сделайте экспорт. Продолжить?"
          onNo={() => setReset(false)}
          onYes={async () => {
            await clearAll();
            store.replace(emptyData());
            setReset(false);
            setMsg({ ok: true, text: "Данные удалены" });
          }}
        />
      )}
    </>
  );
}
