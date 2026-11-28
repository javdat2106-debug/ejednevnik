"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useData, update } from "@/lib/store";
import { addDays, formatDateRu, today } from "@/lib/domain/dates";
import { dayProgress, groupByQuadrant, quadrantOf } from "@/lib/domain/tasks";
import { goalProgress, HORIZON_LABEL } from "@/lib/domain/goals";
import { isDone, isScheduled, toggleLog, streak } from "@/lib/domain/habits";
import { projectProgress } from "@/lib/domain/projects";
import { getDay } from "@/lib/actions";
import { Button, Card, Empty, Input, PageTitle, Progress } from "@/components/ui";
import { Matrix, QuickAdd, TaskEditor, TaskRow } from "@/components/tasks";
import { uid } from "@/lib/domain/dates";
import type { Task } from "@/lib/schema";

function Welcome() {
  return (
    <Card className="text-center py-10" data-testid="welcome">
      <h1 className="text-3xl serif mb-2">✦ Стратегия жизни</h1>
      <p className="mb-1 serif text-lg">
        Не просто успевать больше, а каждый день приближаться к тому, ради чего живёшь.
      </p>
      <p className="mb-6 text-sm" style={{ color: "var(--muted)" }}>
        Пройдите короткую настройку: миссия, ценности, направления, колесо баланса и первые цели.
      </p>
      <div className="flex gap-2 justify-center flex-wrap">
        <Link href="/setup/" className="btn btn-primary">
          Начать настройку
        </Link>
        <Button onClick={() => update((x) => void (x.settings.setupDone = true))}>Пропустить</Button>
      </div>
    </Card>
  );
}

export default function Dashboard() {
  const d = useData();
  const [edit, setEdit] = useState<Task | null>(null);
  const [note, setNote] = useState("");
  const t0 = today();
  if (!d.settings.setupDone) return <Welcome />;
  const day = getDay(d, t0);
  const tasks = d.tasks.filter((t) => t.date === t0);
  const prog = dayProgress(d.tasks, t0);
  const open = tasks.filter((t) => t.status !== "done");
  const rank = { A: 0, B: 1, C: 2, D: 3 };
  const top3 = [...open].sort((a, b) => rank[quadrantOf(a)] - rank[quadrantOf(b)]).slice(0, 3);
  const habits = d.habits.filter((h) => !h.archived && isScheduled(h, t0));
  const events = [...d.tasks.filter((t) => t.date > t0 && t.date <= addDays(t0, 7) && t.status !== "done")]
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .slice(0, 5);
  const topGoals = d.goals
    .filter((g) => g.status === "active" && ["life", "10y", "5y", "3y", "year"].includes(g.horizon))
    .slice(0, 5);
  const activeProjects = d.projects.filter((p) => p.status === "active").slice(0, 4);
  const doneHabits = habits.filter((h) => isDone(d.habitLogs, h.id, t0)).length;

  const blocks: Record<string, ReactNode> = {
    mainGoal: (
      <Card key="mainGoal">
        <p className="text-xs" style={{ color: "var(--muted)" }}>
          Главная цель дня
        </p>
        {day.morning.mainGoal ? (
          <p className="serif text-xl">⭐ {day.morning.mainGoal}</p>
        ) : (
          <p>
            Не задана.{" "}
            <Link className="underline" href="/day/">
              Утренний ритуал →
            </Link>
          </p>
        )}
        {d.mission.purpose && (
          <p className="text-xs mt-2" style={{ color: "var(--muted)" }}>
            Миссия: {d.mission.purpose}
          </p>
        )}
      </Card>
    ),
    top3: (
      <Card key="top3">
        <h2 className="font-semibold mb-1">Три приоритетные задачи</h2>
        {top3.length === 0 ? (
          <Empty>На сегодня задач нет</Empty>
        ) : (
          top3.map((t) => <TaskRow key={t.id} task={t} onEdit={setEdit} />)
        )}
      </Card>
    ),
    matrix: (
      <div key="matrix">
        <h2 className="font-semibold mb-2">Матрица Эйзенхауэра — сегодня</h2>
        <Matrix tasks={tasks} onEdit={setEdit} />
      </div>
    ),
    schedule: (
      <Card key="schedule">
        <h2 className="font-semibold mb-1">Расписание дня</h2>
        {day.blocks.length === 0 && !tasks.some((t) => t.time) ? (
          <Empty>
            Блоков нет.{" "}
            <Link className="underline" href="/day/">
              Спланировать →
            </Link>
          </Empty>
        ) : (
          <ul className="text-sm">
            {[
              ...day.blocks.map((b) => ({ k: b.id, at: b.start, label: `${b.start}–${b.end} ${b.title}` })),
              ...tasks
                .filter((t) => t.time)
                .map((t) => ({ k: t.id, at: t.time, label: `${t.time} ${t.title}` })),
            ]
              .sort((a, b) => a.at.localeCompare(b.at))
              .map((x) => (
                <li key={x.k}>{x.label}</li>
              ))}
          </ul>
        )}
      </Card>
    ),
    progress: (
      <Card key="progress">
        <h2 className="font-semibold mb-1">Прогресс дня</h2>
        <Progress value={prog.percent} label="Прогресс задач дня" />
        <p className="text-sm mt-1" data-testid="day-progress">
          {prog.done} из {prog.total} задач ({prog.percent}%)
        </p>
        <p className="text-xs" style={{ color: "var(--muted)" }}>
          Группы:{" "}
          {(["A", "B", "C", "D"] as const).map((q) => `${q}:${groupByQuadrant(tasks)[q].length}`).join(" ")}
        </p>
      </Card>
    ),
    goals: (
      <Card key="goals">
        <h2 className="font-semibold mb-2">Прогресс целей</h2>
        {topGoals.length === 0 ? (
          <Empty>
            Целей пока нет.{" "}
            <Link className="underline" href="/goals/">
              Поставить →
            </Link>
          </Empty>
        ) : (
          topGoals.map((g) => (
            <div key={g.id} className="mb-2">
              <div className="flex justify-between text-sm">
                <span>
                  {g.title}{" "}
                  <span className="text-xs" style={{ color: "var(--muted)" }}>
                    ({HORIZON_LABEL[g.horizon]})
                  </span>
                </span>
                <span>{goalProgress(g, d.goals)}%</span>
              </div>
              <Progress value={goalProgress(g, d.goals)} label={g.title} />
            </div>
          ))
        )}
      </Card>
    ),
    habits: (
      <Card key="habits">
        <h2 className="font-semibold mb-1">
          Привычки сегодня ({doneHabits}/{habits.length})
        </h2>
        {habits.length === 0 ? (
          <Empty>
            Нет привычек на сегодня.{" "}
            <Link className="underline" href="/habits/">
              Добавить →
            </Link>
          </Empty>
        ) : (
          habits.map((h) => (
            <label key={h.id} className="flex gap-2 items-center py-1">
              <input
                type="checkbox"
                className="size-5 accent-[var(--accent)]"
                checked={isDone(d.habitLogs, h.id, t0)}
                onChange={() => update((x) => void (x.habitLogs = toggleLog(x.habitLogs, h.id, t0)))}
              />{" "}
              {h.name}{" "}
              <span className="text-xs" style={{ color: "var(--muted)" }}>
                🔥{streak(h, d.habitLogs, t0)}
              </span>
            </label>
          ))
        )}
      </Card>
    ),
    events: (
      <Card key="events">
        <h2 className="font-semibold mb-1">Ближайшие события</h2>
        {events.length === 0 ? (
          <Empty>На ближайшую неделю ничего не запланировано</Empty>
        ) : (
          events.map((t) => (
            <p key={t.id} className="text-sm">
              {formatDateRu(t.date, { day: "numeric", month: "short" })} {t.time} — {t.title}
            </p>
          ))
        )}
      </Card>
    ),
    projects: (
      <Card key="projects">
        <h2 className="font-semibold mb-1">Активные проекты</h2>
        {activeProjects.length === 0 ? (
          <Empty>Нет активных проектов</Empty>
        ) : (
          activeProjects.map((p) => (
            <div key={p.id} className="mb-2">
              <div className="flex justify-between text-sm">
                <span>{p.name}</span>
                <span>{projectProgress(p)}%</span>
              </div>
              <Progress value={projectProgress(p)} label={p.name} />
            </div>
          ))
        )}
      </Card>
    ),
    quick: (
      <Card key="quick">
        <h2 className="font-semibold mb-2">Быстро добавить</h2>
        <QuickAdd date={t0} />
        <form
          className="flex gap-2 mt-2"
          onSubmit={(e) => {
            e.preventDefault();
            const v = note.trim();
            if (v) {
              update(
                (x) =>
                  void x.ideas.unshift({
                    id: uid(),
                    text: v,
                    kind: "thought",
                    tags: [],
                    createdAt: new Date().toISOString(),
                    converted: "",
                  }),
              );
              setNote("");
            }
          }}
        >
          <Input
            aria-label="Быстрая заметка"
            placeholder="Быстрая заметка в «Идеи»…"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <Button type="submit">Сохранить</Button>
        </form>
      </Card>
    ),
  };

  return (
    <>
      <PageTitle
        title={formatDateRu(t0, { weekday: "long", day: "numeric", month: "long" })}
        subtitle="Каждый день — ближе к тому, ради чего живёшь"
      />
      <div className="grid gap-4">
        {d.settings.dashboard.filter((b) => b.visible).map((b) => blocks[b.key])}
      </div>
      {edit && <TaskEditor task={edit} onClose={() => setEdit(null)} />}
    </>
  );
}
