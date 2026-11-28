"use client";
import { useState } from "react";
import { useData } from "@/lib/store";
import { addDays, today, weekStart } from "@/lib/domain/dates";
import { quadrantTimeShare } from "@/lib/domain/tasks";
import { Card, PageTitle, Select, Tabs } from "@/components/ui";
import { Matrix, QuickAdd, TaskEditor } from "@/components/tasks";
import { DateNav } from "@/components/DateNav";
import { newTask } from "@/lib/actions";
import type { Task } from "@/lib/schema";

type Scope = "day" | "week" | "open";

export default function TasksPage() {
  const d = useData();
  const [date, setDate] = useState(today());
  const [scope, setScope] = useState<Scope>("day");
  const [goal, setGoal] = useState("");
  const [edit, setEdit] = useState<Task | null>(null);
  let tasks = d.tasks;
  if (scope === "day") tasks = tasks.filter((t) => t.date === date);
  if (scope === "week")
    tasks = tasks.filter((t) => t.date >= weekStart(date) && t.date <= addDays(weekStart(date), 6));
  if (scope === "open") tasks = tasks.filter((t) => t.status !== "done");
  if (goal) tasks = tasks.filter((t) => t.goalId === goal);
  const share = quadrantTimeShare(d.tasks, "week", date);
  return (
    <>
      <PageTitle
        title="Матрица Эйзенхауэра"
        subtitle="A — выполнить · B — запланировать · C — делегировать · D — исключить"
      />
      <div className="flex flex-wrap gap-3 items-center mb-3">
        <Tabs<Scope>
          value={scope}
          onChange={setScope}
          items={[
            ["day", "День"],
            ["week", "Неделя"],
            ["open", "Все открытые"],
          ]}
        />
        <Select
          aria-label="Фильтр по цели"
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          style={{ maxWidth: 260 }}
        >
          <option value="">Все цели</option>
          {d.goals.map((g) => (
            <option key={g.id} value={g.id}>
              {g.title}
            </option>
          ))}
        </Select>
      </div>
      {scope !== "open" && (
        <div className="mb-3">
          <DateNav date={date} onChange={setDate} step={scope === "week" ? 7 : 1} />
        </div>
      )}
      <div className="mb-3">
        <QuickAdd date={date} />
      </div>
      <Matrix tasks={tasks} onEdit={setEdit} />
      <Card className="mt-4" data-testid="b-share">
        <h2 className="font-semibold mb-1">Анализ времени недели</h2>
        <p className="text-sm">
          Квадрант B (важное, несрочное — стратегия): <b>{share.share.B}%</b> времени ({share.minutes.B} мин
          из {share.total}). A: {share.share.A}% · C: {share.share.C}% · D: {share.share.D}%.
        </p>
        <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
          {share.total === 0
            ? "Нет запланированных задач с длительностью."
            : share.share.B >= 50
              ? "Отлично: большая часть времени уходит на главное."
              : share.share.B >= 20
                ? "Хорошо, но стоит увеличить долю B."
                : "Мало времени на стратегически важное — запланируйте задачи B."}
        </p>
      </Card>
      {edit && <TaskEditor task={edit} onClose={() => setEdit(null)} />}
      <button className="sr-only" onClick={() => setEdit(newTask({ title: "", date }))}>
        Новая задача подробно
      </button>
    </>
  );
}
