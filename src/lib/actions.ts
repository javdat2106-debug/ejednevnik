import { store } from "./store";
import { TaskSchema, type Task, type AppData, DaySchema, type Day, type Goal } from "./schema";
import { uid, today } from "./domain/dates";
import { completeWithRepeat, moveToQuadrant, rescheduleTasks, type Quadrant } from "./domain/tasks";
import { removeGoal } from "./domain/goals";

export function newTask(p: Partial<Task> = {}): Task {
  return TaskSchema.parse({
    id: uid(),
    title: "Задача",
    date: today(),
    createdAt: new Date().toISOString(),
    ...p,
  });
}

export function addTask(p: Partial<Task>): Task | null {
  const parsed = TaskSchema.safeParse({
    id: uid(),
    date: today(),
    createdAt: new Date().toISOString(),
    ...p,
  });
  if (!parsed.success) return null;
  store.update((d) => void d.tasks.push(parsed.data));
  return parsed.data;
}
export function saveTask(t: Task) {
  store.update((d) => {
    const i = d.tasks.findIndex((x) => x.id === t.id);
    if (i >= 0) d.tasks[i] = t;
    else d.tasks.push(t);
  });
}
export function deleteTask(id: string) {
  store.update((d) => void (d.tasks = d.tasks.filter((t) => t.id !== id)));
}
export function toggleTask(id: string) {
  store.update((d) => {
    const i = d.tasks.findIndex((t) => t.id === id);
    if (i < 0) return;
    const { done, next } = completeWithRepeat(d.tasks[i], uid());
    d.tasks[i] = done;
    if (next) d.tasks.push(next);
  });
}
export function moveTask(id: string, q: Quadrant) {
  store.update((d) => {
    const i = d.tasks.findIndex((t) => t.id === id);
    if (i >= 0) d.tasks[i] = moveToQuadrant(d.tasks[i], q);
  });
}
export function carryOver(ids: string[], toDate: string) {
  store.update((d) => void (d.tasks = rescheduleTasks(d.tasks, ids, toDate)));
}
export function getDay(d: AppData, date: string): Day {
  return d.days[date] ?? DaySchema.parse({});
}
export function patchDay(date: string, fn: (day: Day) => void) {
  store.update((d) => {
    const day = d.days[date] ?? DaySchema.parse({});
    fn(day);
    d.days[date] = day;
  });
}
export function deleteGoal(id: string) {
  store.update((d) => {
    d.goals = removeGoal(d.goals, id);
    d.tasks = d.tasks.map((t) => (t.goalId === id ? { ...t, goalId: "" } : t));
  });
}
export function saveGoal(g: Goal) {
  store.update((d) => {
    const i = d.goals.findIndex((x) => x.id === g.id);
    if (i >= 0) d.goals[i] = g;
    else d.goals.push(g);
  });
}
