"use client";
import { useState } from "react";
import { useData } from "@/lib/store";
import { addDays, today, uid, minutes } from "@/lib/domain/dates";
import {
  Button,
  Card,
  Empty,
  Field,
  Input,
  PageTitle,
  Select,
  Stars,
  Tabs,
  Textarea,
  ConfirmModal,
} from "@/components/ui";
import { DateNav } from "@/components/DateNav";
import { Matrix, QuickAdd, TaskEditor, TaskRow } from "@/components/tasks";
import { carryOver, getDay, newTask, patchDay } from "@/lib/actions";
import { dayProgress, unfinishedOn } from "@/lib/domain/tasks";
import type { Task, TimeBlock } from "@/lib/schema";

type Tab = "morning" | "plan" | "evening";
const KINDS: Record<TimeBlock["kind"], string> = {
  work: "Работа",
  meeting: "Встреча",
  call: "Звонок",
  errand: "Поручение",
  personal: "Личное",
  family: "Семья",
  rest: "Отдых",
  other: "Другое",
};

export default function DayPage() {
  const d = useData();
  const [date, setDate] = useState(today());
  const [tab, setTab] = useState<Tab>("plan");
  const [edit, setEdit] = useState<Task | null>(null);
  const day = getDay(d, date);
  const m = day.morning;
  const e = day.evening;
  const tasks = d.tasks.filter((t) => t.date === date);
  const prog = dayProgress(d.tasks, date);
  const setM = (fn: (m: typeof day.morning) => void) => patchDay(date, (x) => fn(x.morning));
  const setE = (fn: (m: typeof day.evening) => void) => patchDay(date, (x) => fn(x.evening));

  return (
    <>
      <PageTitle title="День" subtitle={`Выполнено ${prog.done} из ${prog.total} (${prog.percent}%)`} />
      <div className="mb-3">
        <DateNav date={date} onChange={setDate} />
      </div>
      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        items={[
          ["morning", "🌅 Утро"],
          ["plan", "📋 План дня"],
          ["evening", "🌙 Вечер"],
        ]}
      />

      {tab === "morning" && (
        <Card>
          <h2 className="text-lg font-semibold mb-3">Утренний ритуал</h2>
          <Field label="Моё состояние">
            <Input value={m.state} onChange={(ev) => setM((x) => void (x.state = ev.target.value))} />
          </Field>
          <Field label={`Уровень энергии: ${m.energy}/10`}>
            <Stars label="Энергия" value={m.energy} onChange={(n) => setM((x) => void (x.energy = n))} />
          </Field>
          <Field label="Намерение на день">
            <Input value={m.intention} onChange={(ev) => setM((x) => void (x.intention = ev.target.value))} />
          </Field>
          <Field label="Главная цель дня">
            <Input value={m.mainGoal} onChange={(ev) => setM((x) => void (x.mainGoal = ev.target.value))} />
          </Field>
          {[0, 1, 2].map((i) => (
            <Field key={i} label={`Главный результат ${i + 1}`}>
              <Input
                value={m.top3[i] ?? ""}
                onChange={(ev) =>
                  setM((x) => {
                    const a = [...x.top3];
                    while (a.length < 3) a.push("");
                    a[i] = ev.target.value;
                    x.top3 = a;
                  })
                }
              />
            </Field>
          ))}
          <Field label="За что я благодарен">
            <Textarea
              value={m.gratitude}
              onChange={(ev) => setM((x) => void (x.gratitude = ev.target.value))}
            />
          </Field>
          <Field label="Какое качество характера развиваю сегодня">
            <Input value={m.quality} onChange={(ev) => setM((x) => void (x.quality = ev.target.value))} />
          </Field>
          <p className="text-xs" style={{ color: "var(--muted)" }}>
            Сохраняется автоматически.
          </p>
        </Card>
      )}

      {tab === "plan" && (
        <div className="grid gap-4">
          {m.mainGoal && (
            <Card>
              <span className="text-xs" style={{ color: "var(--muted)" }}>
                Главная цель дня
              </span>
              <p className="serif text-lg">⭐ {m.mainGoal}</p>
            </Card>
          )}
          <QuickAdd date={date} />
          <Matrix tasks={tasks} onEdit={setEdit} />
          <Schedule date={date} tasks={tasks} onEdit={setEdit} />
          <Card>
            <Field label="Заметки дня">
              <Textarea
                value={day.notes}
                onChange={(ev) => patchDay(date, (x) => void (x.notes = ev.target.value))}
              />
            </Field>
          </Card>
        </div>
      )}

      {tab === "evening" && (
        <div className="grid gap-4">
          <Card>
            <h2 className="text-lg font-semibold mb-3">Вечерний ритуал</h2>
            <Field label="Что я сегодня выполнил?">
              <Textarea
                value={e.done}
                onChange={(ev) => setE((x) => void (x.done = ev.target.value))}
                placeholder={tasks
                  .filter((t) => t.status === "done")
                  .map((t) => t.title)
                  .join("; ")}
              />
            </Field>
            <Field label="Какие цели приблизил?">
              <Textarea
                value={e.advanced}
                onChange={(ev) => setE((x) => void (x.advanced = ev.target.value))}
              />
            </Field>
            <Field label="Что осталось невыполненным?">
              <Textarea value={e.undone} onChange={(ev) => setE((x) => void (x.undone = ev.target.value))} />
            </Field>
            <Field label="Почему не выполнил?">
              <Textarea value={e.why} onChange={(ev) => setE((x) => void (x.why = ev.target.value))} />
            </Field>
            <Field label="Какие ошибки допустил?">
              <Textarea
                value={e.mistakes}
                onChange={(ev) => setE((x) => void (x.mistakes = ev.target.value))}
              />
            </Field>
            <Field label="Чему научился?">
              <Textarea
                value={e.learned}
                onChange={(ev) => setE((x) => void (x.learned = ev.target.value))}
              />
            </Field>
            <Field label="За что благодарен?">
              <Textarea
                value={e.gratitude}
                onChange={(ev) => setE((x) => void (x.gratitude = ev.target.value))}
              />
            </Field>
            <Field label="Что улучшить завтра?">
              <Textarea
                value={e.improve}
                onChange={(ev) => setE((x) => void (x.improve = ev.target.value))}
              />
            </Field>
            <Field label={`Оценка дня: ${e.rating || "—"}/10`}>
              <Stars label="Оценка дня" value={e.rating} onChange={(n) => setE((x) => void (x.rating = n))} />
            </Field>
            <Button variant="primary" onClick={() => setE((x) => void (x.saved = true))}>
              Завершить день
            </Button>
            {e.saved && (
              <span role="status" className="ml-2 text-sm" style={{ color: "var(--ok)" }}>
                День завершён ✓
              </span>
            )}
          </Card>
          <CarryOver date={date} />
        </div>
      )}
      {edit && <TaskEditor task={edit} onClose={() => setEdit(null)} />}
      <button className="sr-only" onClick={() => setEdit(newTask({ title: "", date }))}>
        Новая задача подробно
      </button>
    </>
  );
}

function CarryOver({ date }: { date: string }) {
  const d = useData();
  const open = unfinishedOn(d.tasks, date);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [ask, setAsk] = useState(false);
  const [done, setDone] = useState(0);
  const toggle = (id: string) =>
    setSel((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  return (
    <Card data-testid="carryover">
      <h2 className="text-lg font-semibold mb-2">Перенос незавершённых задач</h2>
      {open.length === 0 ? (
        <Empty>{done ? `Перенесено задач: ${done}` : "Незавершённых задач нет 🎉"}</Empty>
      ) : (
        <>
          {open.map((t) => (
            <label key={t.id} className="flex gap-2 items-center py-1">
              <input
                type="checkbox"
                className="size-5"
                checked={sel.has(t.id)}
                onChange={() => toggle(t.id)}
                aria-label={`Перенести: ${t.title}`}
              />{" "}
              {t.title}
            </label>
          ))}
          <div className="flex gap-2 mt-2">
            <Button size="sm" onClick={() => setSel(new Set(open.map((t) => t.id)))}>
              Выбрать все
            </Button>
            <Button variant="primary" disabled={sel.size === 0} onClick={() => setAsk(true)}>
              Перенести на завтра ({sel.size})
            </Button>
          </div>
        </>
      )}
      {ask && (
        <ConfirmModal
          yesLabel="Перенести"
          message={`Перенести задач: ${sel.size} на ${addDays(date, 1)}?`}
          onNo={() => setAsk(false)}
          onYes={() => {
            carryOver([...sel], addDays(date, 1));
            setDone(sel.size);
            setSel(new Set());
            setAsk(false);
          }}
        />
      )}
    </Card>
  );
}

function Schedule({ date, tasks, onEdit }: { date: string; tasks: Task[]; onEdit: (t: Task) => void }) {
  const d = useData();
  const blocks = [...getDay(d, date).blocks].sort((a, b) => minutes(a.start) - minutes(b.start));
  const [b, setB] = useState({
    start: "09:00",
    end: "10:00",
    title: "",
    kind: "work" as TimeBlock["kind"],
    taskId: "",
  });
  const [err, setErr] = useState("");
  const add = () => {
    if (!b.title.trim() && !b.taskId) return setErr("Укажите название блока или выберите задачу");
    if (minutes(b.end) <= minutes(b.start)) return setErr("Конец должен быть позже начала");
    const title = b.title.trim() || tasks.find((t) => t.id === b.taskId)?.title || "Блок";
    patchDay(
      date,
      (x) =>
        void x.blocks.push({ id: uid(), start: b.start, end: b.end, title, kind: b.kind, taskId: b.taskId }),
    );
    setErr("");
    setB({ ...b, title: "", taskId: "" });
  };
  const timed = tasks.filter((t) => t.time).sort((a, z) => a.time.localeCompare(z.time));
  return (
    <Card>
      <h2 className="text-lg font-semibold mb-2">Расписание (тайм-блоки)</h2>
      {blocks.length === 0 && timed.length === 0 && <Empty>Блоков пока нет</Empty>}
      <ul data-testid="blocks">
        {blocks.map((bl) => (
          <li
            key={bl.id}
            className="flex gap-2 items-center py-1 border-b"
            style={{ borderColor: "var(--border)" }}
          >
            <span className="w-28 text-sm tabular-nums">
              {bl.start}–{bl.end}
            </span>
            <span className="flex-1">
              {bl.title}{" "}
              <span className="text-xs" style={{ color: "var(--muted)" }}>
                · {KINDS[bl.kind]}
              </span>
            </span>
            <Button
              size="sm"
              aria-label={`Удалить блок ${bl.title}`}
              onClick={() => patchDay(date, (x) => void (x.blocks = x.blocks.filter((y) => y.id !== bl.id)))}
            >
              ✕
            </Button>
          </li>
        ))}
      </ul>
      {timed.length > 0 && (
        <div className="mt-2">
          <p className="text-xs" style={{ color: "var(--muted)" }}>
            Задачи со временем
          </p>
          {timed.map((t) => (
            <TaskRow key={t.id} task={t} onEdit={onEdit} compact />
          ))}
        </div>
      )}
      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 mt-3 no-print">
        <Input
          type="time"
          aria-label="Начало блока"
          value={b.start}
          onChange={(e) => setB({ ...b, start: e.target.value })}
        />
        <Input
          type="time"
          aria-label="Конец блока"
          value={b.end}
          onChange={(e) => setB({ ...b, end: e.target.value })}
        />
        <Select
          aria-label="Тип блока"
          value={b.kind}
          onChange={(e) => setB({ ...b, kind: e.target.value as TimeBlock["kind"] })}
        >
          {Object.entries(KINDS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Задача блока"
          value={b.taskId}
          onChange={(e) => setB({ ...b, taskId: e.target.value })}
        >
          <option value="">— задача —</option>
          {tasks.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </Select>
        <Input
          aria-label="Название блока"
          placeholder="Название блока"
          value={b.title}
          onChange={(e) => setB({ ...b, title: e.target.value })}
        />
        <Button variant="primary" onClick={add}>
          Добавить блок
        </Button>
      </div>
      {err && (
        <p role="alert" className="text-sm mt-1" style={{ color: "var(--danger)" }}>
          {err}
        </p>
      )}
    </Card>
  );
}
