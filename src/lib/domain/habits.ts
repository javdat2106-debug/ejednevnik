import type { Habit, AppData } from "../schema";
import { addDays, datesBetween, weekStart, weekdayIndex } from "./dates";

type Logs = AppData["habitLogs"];

export function isDone(logs: Logs, habitId: string, date: string): boolean {
  return logs.some((l) => l.habitId === habitId && l.date === date);
}

export function toggleLog(logs: Logs, habitId: string, date: string): Logs {
  return isDone(logs, habitId, date)
    ? logs.filter((l) => !(l.habitId === habitId && l.date === date))
    : [...logs, { habitId, date }];
}

/** Запланирована ли привычка на дату. Недельные «N раз в неделю» доступны в любой день. */
export function isScheduled(h: Habit, date: string): boolean {
  if (h.kind === "weekly") return true;
  return h.days.includes(weekdayIndex(date));
}

export function weekCount(logs: Logs, habitId: string, date: string): number {
  const ws = weekStart(date);
  const we = addDays(ws, 6);
  return logs.filter((l) => l.habitId === habitId && l.date >= ws && l.date <= we).length;
}

/** Серия: для daily — подряд выполненные запланированные дни до сегодня; для weekly — подряд недель с выполненной нормой. */
export function streak(h: Habit, logs: Logs, todayStr: string): number {
  if (h.kind === "weekly") {
    let n = 0;
    let ws = weekStart(todayStr);
    // текущая неделя засчитывается, если норма уже выполнена; иначе начинаем с предыдущей
    if (weekCount(logs, h.id, ws) < h.timesPerWeek) ws = addDays(ws, -7);
    while (weekCount(logs, h.id, ws) >= h.timesPerWeek && n < 1000) {
      n++;
      ws = addDays(ws, -7);
    }
    return n;
  }
  let n = 0;
  let d = todayStr;
  // если сегодня запланировано, но ещё не выполнено — серия не прерывается
  if (isScheduled(h, d) && !isDone(logs, h.id, d)) d = addDays(d, -1);
  for (let i = 0; i < 3650; i++) {
    if (isScheduled(h, d)) {
      if (!isDone(logs, h.id, d)) break;
      n++;
    }
    d = addDays(d, -1);
  }
  return n;
}

export function completion(
  h: Habit,
  logs: Logs,
  from: string,
  to: string,
): { done: number; planned: number; percent: number } {
  const dates = datesBetween(from, to);
  if (h.kind === "weekly") {
    const weeks = new Set(dates.map(weekStart));
    const planned = weeks.size * h.timesPerWeek;
    const done = Math.min(
      logs.filter((l) => l.habitId === h.id && l.date >= from && l.date <= to).length,
      planned,
    );
    return { done, planned, percent: planned ? Math.round((done / planned) * 100) : 0 };
  }
  const sched = dates.filter((d) => isScheduled(h, d));
  const done = sched.filter((d) => isDone(logs, h.id, d)).length;
  return { done, planned: sched.length, percent: sched.length ? Math.round((done / sched.length) * 100) : 0 };
}

export function periodRange(kind: "week" | "month" | "year", ref: string): [string, string] {
  if (kind === "week") return [weekStart(ref), addDays(weekStart(ref), 6)];
  if (kind === "month") {
    const [y, m] = ref.split("-").map(Number);
    const last = new Date(y, m, 0).getDate();
    return [`${ref.slice(0, 7)}-01`, `${ref.slice(0, 7)}-${String(last).padStart(2, "0")}`];
  }
  return [`${ref.slice(0, 4)}-01-01`, `${ref.slice(0, 4)}-12-31`];
}
