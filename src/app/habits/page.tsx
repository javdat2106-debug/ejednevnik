"use client";
import { useState } from "react";
import { useData, update } from "@/lib/store";
import { HabitSchema, type Habit } from "@/lib/schema";
import { addDays, datesBetween, parseDate, today, uid, weekStart } from "@/lib/domain/dates";
import {
  completion,
  isDone,
  isScheduled,
  periodRange,
  streak,
  toggleLog,
  weekCount,
} from "@/lib/domain/habits";
import { Button, Card, ConfirmModal, Empty, Field, Input, Modal, PageTitle, Select } from "@/components/ui";

const DAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const SUGGEST = [
  "Утренний подъём",
  "Молитва",
  "Чтение",
  "Физические упражнения",
  "Пешая прогулка",
  "Изучение языка",
  "Медитация",
  "Вечерний самоанализ",
  "Своевременный отход ко сну",
];

function HabitForm({ habit, onClose }: { habit: Habit; onClose: () => void }) {
  const [h, setH] = useState(habit);
  const [err, setErr] = useState("");
  const save = () => {
    const r = HabitSchema.safeParse(h);
    if (!r.success) return setErr(r.error.issues[0].message);
    if (r.data.kind === "daily" && r.data.days.length === 0)
      return setErr("Выберите хотя бы один день недели");
    update((x) => {
      const i = x.habits.findIndex((y) => y.id === h.id);
      if (i >= 0) x.habits[i] = r.data;
      else x.habits.push(r.data);
    });
    onClose();
  };
  return (
    <Modal title={habit.name ? "Привычка" : "Новая привычка"} onClose={onClose}>
      <Field label="Название">
        <Input list="habit-suggest" value={h.name} onChange={(e) => setH({ ...h, name: e.target.value })} />
      </Field>
      <datalist id="habit-suggest">
        {SUGGEST.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
      {err && (
        <p role="alert" className="text-sm mb-2" style={{ color: "var(--danger)" }}>
          {err}
        </p>
      )}
      <Field label="Тип">
        <Select value={h.kind} onChange={(e) => setH({ ...h, kind: e.target.value as Habit["kind"] })}>
          <option value="daily">Ежедневная / по дням недели</option>
          <option value="weekly">Еженедельная (N раз в неделю)</option>
        </Select>
      </Field>
      {h.kind === "daily" ? (
        <fieldset className="mb-3">
          <legend className="text-sm font-medium mb-1">Дни недели</legend>
          <div className="flex gap-1 flex-wrap">
            {DAYS.map((n, i) => (
              <button
                key={n}
                type="button"
                aria-pressed={h.days.includes(i)}
                className={`btn btn-sm ${h.days.includes(i) ? "btn-primary" : ""}`}
                onClick={() =>
                  setH({
                    ...h,
                    days: h.days.includes(i) ? h.days.filter((x) => x !== i) : [...h.days, i].sort(),
                  })
                }
              >
                {n}
              </button>
            ))}
          </div>
        </fieldset>
      ) : (
        <Field label="Раз в неделю">
          <Input
            type="number"
            min={1}
            max={7}
            value={h.timesPerWeek}
            onChange={(e) => setH({ ...h, timesPerWeek: Math.min(7, Math.max(1, Number(e.target.value))) })}
          />
        </Field>
      )}
      <div className="flex justify-end gap-2">
        <Button onClick={onClose}>Отмена</Button>
        <Button variant="primary" onClick={save}>
          Сохранить
        </Button>
      </div>
    </Modal>
  );
}

function MonthCalendar({ h }: { h: Habit }) {
  const d = useData();
  const t = today();
  const [from, to] = periodRange("month", t);
  const dates = datesBetween(from, to);
  const offset = (parseDate(from).getDay() + 6) % 7;
  return (
    <div className="grid grid-cols-7 gap-1 text-xs max-w-xs" aria-label={`Календарь привычки ${h.name}`}>
      {DAYS.map((n) => (
        <div key={n} className="text-center" style={{ color: "var(--muted)" }}>
          {n}
        </div>
      ))}
      {Array.from({ length: offset }).map((_, i) => (
        <div key={`o${i}`} />
      ))}
      {dates.map((dt) => {
        const done = isDone(d.habitLogs, h.id, dt);
        return (
          <button
            key={dt}
            type="button"
            onClick={() => update((x) => void (x.habitLogs = toggleLog(x.habitLogs, h.id, dt)))}
            aria-label={`${dt}${done ? ": выполнено" : ""}`}
            aria-pressed={done}
            className="rounded aspect-square"
            style={{
              background: done ? "var(--accent)" : isScheduled(h, dt) ? "var(--surface-2)" : "transparent",
              color: done ? "var(--accent-fg)" : "var(--text)",
              border: dt === t ? "2px solid var(--accent)" : "1px solid var(--border)",
            }}
          >
            {Number(dt.slice(8))}
          </button>
        );
      })}
    </div>
  );
}

export default function HabitsPage() {
  const d = useData();
  const [date, setDate] = useState(today());
  const [edit, setEdit] = useState<Habit | null>(null);
  const [del, setDel] = useState<Habit | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const habits = d.habits.filter((h) => !h.archived);
  const ws = weekStart(date);
  const week = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  const stat = (h: Habit, k: "week" | "month" | "year") => {
    const [f, t] = periodRange(k, date);
    return completion(h, d.habitLogs, f, t).percent;
  };
  return (
    <>
      <PageTitle
        title="Привычки"
        subtitle="Маленькие ежедневные шаги к большим целям"
        actions={
          <Button
            variant="primary"
            onClick={() =>
              setEdit({ ...HabitSchema.parse({ id: uid(), name: "x", createdAt: today() }), name: "" })
            }
          >
            + Привычка
          </Button>
        }
      />
      <div className="flex gap-2 items-center mb-3 no-print">
        <Button size="sm" aria-label="Предыдущая неделя" onClick={() => setDate(addDays(date, -7))}>
          ←
        </Button>
        <span className="text-sm">Неделя с {ws}</span>
        <Button size="sm" aria-label="Следующая неделя" onClick={() => setDate(addDays(date, 7))}>
          →
        </Button>
        <Button size="sm" onClick={() => setDate(today())}>
          Сегодня
        </Button>
      </div>
      {habits.length === 0 ? (
        <Card>
          <Empty>Привычек пока нет. Добавьте первую — например, «Чтение».</Empty>
        </Card>
      ) : (
        <div className="grid gap-3">
          {habits.map((h) => (
            <Card key={h.id} data-testid="habit-card">
              <div className="flex flex-wrap justify-between gap-2 items-start">
                <div>
                  <h3 className="font-semibold text-lg">{h.name}</h3>
                  <p className="text-xs" style={{ color: "var(--muted)" }}>
                    {h.kind === "weekly"
                      ? `${h.timesPerWeek} раз в неделю (на этой неделе: ${weekCount(d.habitLogs, h.id, date)})`
                      : h.days.length === 7
                        ? "Каждый день"
                        : h.days.map((i) => DAYS[i]).join(", ")}
                  </p>
                </div>
                <div className="flex gap-1">
                  <Button size="sm" onClick={() => setOpen(open === h.id ? null : h.id)}>
                    Календарь
                  </Button>
                  <Button size="sm" onClick={() => setEdit(h)}>
                    Изменить
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    aria-label={`Удалить привычку ${h.name}`}
                    onClick={() => setDel(h)}
                  >
                    Удалить
                  </Button>
                </div>
              </div>
              <div className="flex gap-1 my-2 flex-wrap">
                {week.map((dt, i) => (
                  <label
                    key={dt}
                    className="flex flex-col items-center text-xs gap-1"
                    style={{ opacity: isScheduled(h, dt) ? 1 : 0.4 }}
                  >
                    {DAYS[i]}
                    <input
                      type="checkbox"
                      className="size-6 accent-[var(--accent)]"
                      checked={isDone(d.habitLogs, h.id, dt)}
                      onChange={() => update((x) => void (x.habitLogs = toggleLog(x.habitLogs, h.id, dt)))}
                      aria-label={`${h.name}: ${dt}`}
                    />
                  </label>
                ))}
              </div>
              <p className="text-sm" data-testid="habit-stats">
                🔥 Серия: <b>{streak(h, d.habitLogs, today())}</b> · Неделя {stat(h, "week")}% · Месяц{" "}
                {stat(h, "month")}% · Год {stat(h, "year")}%
              </p>
              {open === h.id && (
                <div className="mt-3">
                  <MonthCalendar h={h} />
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
      {edit && <HabitForm habit={edit} onClose={() => setEdit(null)} />}
      {del && (
        <ConfirmModal
          message={`Удалить привычку «${del.name}» и всю её историю?`}
          onNo={() => setDel(null)}
          onYes={() => {
            update((x) => {
              x.habits = x.habits.filter((h) => h.id !== del.id);
              x.habitLogs = x.habitLogs.filter((l) => l.habitId !== del.id);
            });
            setDel(null);
          }}
        />
      )}
    </>
  );
}
