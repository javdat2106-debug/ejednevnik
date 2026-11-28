"use client";
import { useState } from "react";
import { useData } from "@/lib/store";
import { TaskSchema, type Task } from "@/lib/schema";
import { QUADRANTS, groupByQuadrant, quadrantOf, type Quadrant } from "@/lib/domain/tasks";
import { goalChain } from "@/lib/domain/goals";
import { addDays, today, uid } from "@/lib/domain/dates";
import { addTask, deleteTask, moveTask, saveTask, toggleTask } from "@/lib/actions";
import { Badge, Button, ConfirmModal, Empty, Field, Input, Modal, Select, Textarea } from "./ui";

export const QCOLOR: Record<Quadrant, string> = {
  A: "var(--qa)",
  B: "var(--qb)",
  C: "var(--qc)",
  D: "var(--qd)",
};
export const QBG: Record<Quadrant, string> = {
  A: "var(--qa-bg)",
  B: "var(--qb-bg)",
  C: "var(--qc-bg)",
  D: "var(--qd-bg)",
};

export function GoalChainText({ goalId }: { goalId: string }) {
  const { goals } = useData();
  if (!goalId) return null;
  const chain = goalChain(goalId, goals);
  if (!chain.length) return null;
  const root = chain[chain.length - 1];
  return (
    <span className="text-xs" style={{ color: "var(--muted)" }} title={chain.map((g) => g.title).join(" → ")}>
      🎯 {chain[0].title}
      {root.id !== chain[0].id && <> → ⭐ {root.title}</>}
    </span>
  );
}

export function QuickAdd({
  date,
  placeholder = "Новая задача…",
  defaults,
}: {
  date: string;
  placeholder?: string;
  defaults?: Partial<Task>;
}) {
  const [v, setV] = useState("");
  const [err, setErr] = useState("");
  const submit = () => {
    const t = addTask({ title: v, date, ...defaults });
    if (!t) setErr("Введите название задачи");
    else {
      setV("");
      setErr("");
    }
  };
  return (
    <div className="no-print">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="flex gap-2"
      >
        <Input
          aria-label="Название новой задачи"
          placeholder={placeholder}
          value={v}
          onChange={(e) => setV(e.target.value)}
        />
        <Button variant="primary" type="submit">
          Добавить
        </Button>
      </form>
      {err && (
        <p role="alert" className="text-sm mt-1" style={{ color: "var(--danger)" }}>
          {err}
        </p>
      )}
    </div>
  );
}

export function TaskRow({
  task,
  onEdit,
  compact,
}: {
  task: Task;
  onEdit: (t: Task) => void;
  compact?: boolean;
}) {
  const q = quadrantOf(task);
  return (
    <div className="flex items-start gap-2 py-1.5" data-testid="task-row">
      <input
        type="checkbox"
        className="mt-1.5 size-5 accent-[var(--accent)]"
        checked={task.status === "done"}
        onChange={() => toggleTask(task.id)}
        aria-label={`Выполнено: ${task.title}`}
      />
      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={() => onEdit(task)}
          className="text-left w-full"
          style={
            task.status === "done" ? { textDecoration: "line-through", color: "var(--muted)" } : undefined
          }
        >
          {task.title}
        </button>
        <div className="flex gap-2 flex-wrap items-center">
          {task.time && (
            <span className="text-xs" style={{ color: "var(--muted)" }}>
              ⏰ {task.time}
            </span>
          )}
          {!compact && <GoalChainText goalId={task.goalId} />}
          {task.repeat !== "none" && (
            <span className="text-xs" aria-label="повторяется">
              🔁
            </span>
          )}
          {task.subtasks.length > 0 && (
            <span className="text-xs" style={{ color: "var(--muted)" }}>
              ☑ {task.subtasks.filter((s) => s.done).length}/{task.subtasks.length}
            </span>
          )}
        </div>
      </div>
      <Badge color={QCOLOR[q]}>{q}</Badge>
    </div>
  );
}

export function TaskEditor({ task, onClose }: { task: Task; onClose: () => void }) {
  const d = useData();
  const [t, setT] = useState<Task>(task);
  const [err, setErr] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [sub, setSub] = useState("");
  const [com, setCom] = useState("");
  const set = <K extends keyof Task>(k: K, v: Task[K]) => setT((x) => ({ ...x, [k]: v }));
  const q = quadrantOf(t);
  const save = () => {
    const r = TaskSchema.safeParse(t);
    if (!r.success) return setErr(r.error.issues[0].message);
    saveTask(r.data);
    onClose();
  };
  return (
    <Modal title={task.title ? "Задача" : "Новая задача"} onClose={onClose} wide>
      <Field label="Название">
        <Input value={t.title} onChange={(e) => set("title", e.target.value)} />
      </Field>
      {err && (
        <p role="alert" style={{ color: "var(--danger)" }} className="mb-2 text-sm">
          {err}
        </p>
      )}
      <Field label="Описание">
        <Textarea value={t.description} onChange={(e) => set("description", e.target.value)} />
      </Field>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <Field label="Дата">
          <Input type="date" value={t.date} onChange={(e) => set("date", e.target.value)} />
        </Field>
        <Field label="Время">
          <Input type="time" value={t.time} onChange={(e) => set("time", e.target.value)} />
        </Field>
        <Field label="Длительность, мин">
          <Input
            type="number"
            min={0}
            value={t.duration}
            onChange={(e) => set("duration", Math.max(0, Number(e.target.value)))}
          />
        </Field>
      </div>
      <div className="flex gap-4 flex-wrap mb-3 items-center">
        <label className="flex gap-2 items-center">
          <input
            type="checkbox"
            className="size-5"
            checked={t.important}
            onChange={(e) => set("important", e.target.checked)}
          />{" "}
          Важно
        </label>
        <label className="flex gap-2 items-center">
          <input
            type="checkbox"
            className="size-5"
            checked={t.urgent}
            onChange={(e) => set("urgent", e.target.checked)}
          />{" "}
          Срочно
        </label>
        <span
          data-testid="quadrant-badge"
          className="px-3 py-1 rounded-lg text-sm"
          style={{ background: QBG[q], color: QCOLOR[q] }}
        >
          Квадрант {q}: {QUADRANTS[q].strategy}
        </span>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Цель">
          <Select aria-label="Цель задачи" value={t.goalId} onChange={(e) => set("goalId", e.target.value)}>
            <option value="">— без цели —</option>
            {d.goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Проект">
          <Select
            aria-label="Проект задачи"
            value={t.projectId}
            onChange={(e) => set("projectId", e.target.value)}
          >
            <option value="">— без проекта —</option>
            {d.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Ответственный">
          <Input value={t.assignee} onChange={(e) => set("assignee", e.target.value)} placeholder="Я / имя" />
        </Field>
        <Field label="Повторяемость">
          <Select value={t.repeat} onChange={(e) => set("repeat", e.target.value as Task["repeat"])}>
            <option value="none">Не повторять</option>
            <option value="daily">Каждый день</option>
            <option value="weekly">Каждую неделю</option>
            <option value="monthly">Каждый месяц</option>
          </Select>
        </Field>
      </div>
      {t.goalId && (
        <p className="mb-3">
          <GoalChainText goalId={t.goalId} />
        </p>
      )}
      <fieldset className="mb-3">
        <legend className="text-sm font-medium mb-1">Подзадачи</legend>
        {t.subtasks.map((s) => (
          <div key={s.id} className="flex gap-2 items-center mb-1">
            <input
              type="checkbox"
              className="size-5"
              checked={s.done}
              aria-label={`Подзадача выполнена: ${s.title}`}
              onChange={() =>
                set(
                  "subtasks",
                  t.subtasks.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)),
                )
              }
            />
            <span className="flex-1">{s.title}</span>
            <Button
              size="sm"
              aria-label={`Удалить подзадачу ${s.title}`}
              onClick={() =>
                set(
                  "subtasks",
                  t.subtasks.filter((x) => x.id !== s.id),
                )
              }
            >
              ✕
            </Button>
          </div>
        ))}
        <div className="flex gap-2">
          <Input
            aria-label="Новая подзадача"
            value={sub}
            onChange={(e) => setSub(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && sub.trim()) {
                e.preventDefault();
                set("subtasks", [...t.subtasks, { id: uid(), title: sub.trim(), done: false }]);
                setSub("");
              }
            }}
            placeholder="Новая подзадача"
          />
          <Button
            onClick={() => {
              if (sub.trim()) {
                set("subtasks", [...t.subtasks, { id: uid(), title: sub.trim(), done: false }]);
                setSub("");
              }
            }}
          >
            +
          </Button>
        </div>
      </fieldset>
      <fieldset className="mb-3">
        <legend className="text-sm font-medium mb-1">Комментарии</legend>
        {t.comments.map((c) => (
          <p key={c.id} className="text-sm border-l-2 pl-2 mb-1" style={{ borderColor: "var(--border)" }}>
            {c.text}
          </p>
        ))}
        <div className="flex gap-2">
          <Input
            aria-label="Новый комментарий"
            value={com}
            onChange={(e) => setCom(e.target.value)}
            placeholder="Комментарий"
          />
          <Button
            onClick={() => {
              if (com.trim()) {
                set("comments", [
                  ...t.comments,
                  { id: uid(), text: com.trim(), at: new Date().toISOString() },
                ]);
                setCom("");
              }
            }}
          >
            +
          </Button>
        </div>
      </fieldset>
      <div className="flex gap-2 justify-between flex-wrap">
        <div className="flex gap-2">
          <Button variant="danger" onClick={() => setConfirm(true)}>
            Удалить
          </Button>
          <Button onClick={() => set("date", addDays(t.date || today(), 1))}>Перенести на +1 день</Button>
        </div>
        <div className="flex gap-2">
          <Button onClick={onClose}>Отмена</Button>
          <Button variant="primary" onClick={save}>
            Сохранить
          </Button>
        </div>
      </div>
      {confirm && (
        <ConfirmModal
          message={`Удалить задачу «${t.title}»?`}
          onNo={() => setConfirm(false)}
          onYes={() => {
            deleteTask(t.id);
            onClose();
          }}
        />
      )}
    </Modal>
  );
}

export function Matrix({ tasks, onEdit }: { tasks: Task[]; onEdit: (t: Task) => void }) {
  const g = groupByQuadrant(tasks);
  const [over, setOver] = useState<Quadrant | null>(null);
  const [confirmD, setConfirmD] = useState(false);
  const order: Quadrant[] = ["A", "B", "C", "D"];
  return (
    <div className="grid md:grid-cols-2 gap-3" data-testid="matrix">
      {order.map((q) => (
        <section
          key={q}
          aria-label={`Квадрант ${q}: ${QUADRANTS[q].title}`}
          data-testid={`quadrant-${q}`}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(q);
          }}
          onDragLeave={() => setOver(null)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(null);
            const id = e.dataTransfer.getData("text/plain");
            if (id) moveTask(id, q);
          }}
          className="rounded-xl p-3 border-2 min-h-40"
          style={{ background: QBG[q], borderColor: over === q ? QCOLOR[q] : "transparent" }}
        >
          <header className="flex justify-between items-baseline mb-2">
            <h3 className="font-semibold" style={{ color: QCOLOR[q] }}>
              {q} · {QUADRANTS[q].title}
            </h3>
            <span className="text-xs" style={{ color: "var(--muted)" }}>
              {QUADRANTS[q].strategy}
            </span>
          </header>
          {g[q].length === 0 && <Empty>Нет задач</Empty>}
          {g[q].map((t) => (
            <div
              key={t.id}
              draggable
              onDragStart={(e) => e.dataTransfer.setData("text/plain", t.id)}
              data-testid="matrix-task"
              className="rounded-lg px-2 mb-1.5"
              style={{ background: "var(--surface)", cursor: "grab" }}
            >
              <TaskRow task={t} onEdit={onEdit} />
              <div className="flex gap-1 pb-1 no-print" role="group" aria-label={`Переместить «${t.title}»`}>
                {order
                  .filter((x) => x !== q)
                  .map((x) => (
                    <Button
                      key={x}
                      size="sm"
                      onClick={() => moveTask(t.id, x)}
                      aria-label={`Переместить «${t.title}» в квадрант ${x}`}
                    >
                      → {x}
                    </Button>
                  ))}
              </div>
            </div>
          ))}
          {q === "D" && g.D.length > 0 && (
            <Button size="sm" variant="danger" onClick={() => setConfirmD(true)}>
              Очистить квадрант D…
            </Button>
          )}
        </section>
      ))}
      {confirmD && (
        <ConfirmModal
          message={`Удалить все задачи квадранта D (${g.D.length})? Это действие необратимо.`}
          yesLabel="Да, удалить все"
          onNo={() => setConfirmD(false)}
          onYes={() => {
            g.D.forEach((t) => deleteTask(t.id));
            setConfirmD(false);
          }}
        />
      )}
    </div>
  );
}
