import type { Task } from "../schema";
import { addDays, addMonths, isInPeriod } from "./dates";

export type Quadrant = "A" | "B" | "C" | "D";

export const QUADRANTS: Record<Quadrant, { title: string; strategy: string; action: string }> = {
  A: { title: "Важное и срочное", strategy: "Выполнить", action: "do" },
  B: { title: "Важное и несрочное", strategy: "Запланировать", action: "plan" },
  C: { title: "Срочное и неважное", strategy: "Делегировать", action: "delegate" },
  D: { title: "Неважное и несрочное", strategy: "Исключить", action: "drop" },
};

export function quadrantOf(t: Pick<Task, "important" | "urgent">): Quadrant {
  if (t.important) return t.urgent ? "A" : "B";
  return t.urgent ? "C" : "D";
}

export function flagsFor(q: Quadrant): Pick<Task, "important" | "urgent"> {
  return { important: q === "A" || q === "B", urgent: q === "A" || q === "C" };
}

export function moveToQuadrant(t: Task, q: Quadrant): Task {
  return { ...t, ...flagsFor(q) };
}

export function groupByQuadrant(tasks: Task[]): Record<Quadrant, Task[]> {
  const g: Record<Quadrant, Task[]> = { A: [], B: [], C: [], D: [] };
  for (const t of tasks) g[quadrantOf(t)].push(t);
  return g;
}

export function toggleDone(t: Task, now = new Date().toISOString()): Task {
  return t.status === "done" ? { ...t, status: "todo", doneAt: "" } : { ...t, status: "done", doneAt: now };
}

export function nextOccurrence(t: Task): string | null {
  if (t.repeat === "none" || !t.date) return null;
  if (t.repeat === "daily") return addDays(t.date, 1);
  if (t.repeat === "weekly") return addDays(t.date, 7);
  return addMonths(t.date, 1);
}

/** Завершение повторяющейся задачи порождает следующий экземпляр. */
export function completeWithRepeat(t: Task, newId: string): { done: Task; next: Task | null } {
  const done = toggleDone(t);
  const nd = nextOccurrence(t);
  if (t.status === "todo" && nd) {
    return {
      done,
      next: {
        ...t,
        id: newId,
        date: nd,
        status: "todo",
        doneAt: "",
        subtasks: t.subtasks.map((s) => ({ ...s, done: false })),
        comments: [],
      },
    };
  }
  return { done, next: null };
}

export function unfinishedOn(tasks: Task[], date: string): Task[] {
  return tasks.filter((t) => t.date === date && t.status !== "done");
}

export function rescheduleTasks(tasks: Task[], ids: string[], toDate: string): Task[] {
  const set = new Set(ids);
  return tasks.map((t) => (set.has(t.id) ? { ...t, date: toDate } : t));
}

export function subtaskProgress(t: Task): number {
  if (!t.subtasks.length) return t.status === "done" ? 100 : 0;
  return Math.round((t.subtasks.filter((s) => s.done).length / t.subtasks.length) * 100);
}

export function dayProgress(tasks: Task[], date: string) {
  const day = tasks.filter((t) => t.date === date);
  const done = day.filter((t) => t.status === "done").length;
  return { total: day.length, done, percent: day.length ? Math.round((done / day.length) * 100) : 0 };
}

/** Доля времени (по длительности), уделённая квадранту B, в периоде. */
export function quadrantTimeShare(tasks: Task[], kind: "week" | "month" | "quarter" | "year", ref: string) {
  const inPeriod = tasks.filter((t) => isInPeriod(t.date, kind, ref));
  const total = inPeriod.reduce((s, t) => s + t.duration, 0);
  const byQ: Record<Quadrant, number> = { A: 0, B: 0, C: 0, D: 0 };
  for (const t of inPeriod) byQ[quadrantOf(t)] += t.duration;
  const share = (q: Quadrant) => (total ? Math.round((byQ[q] / total) * 100) : 0);
  return { total, minutes: byQ, share: { A: share("A"), B: share("B"), C: share("C"), D: share("D") } };
}
