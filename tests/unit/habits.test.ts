import { describe, expect, it } from "vitest";
import { HabitSchema, type Habit } from "@/lib/schema";
import {
  completion,
  isDone,
  isScheduled,
  periodRange,
  streak,
  toggleLog,
  weekCount,
} from "@/lib/domain/habits";

const h = (p: Partial<Habit> = {}): Habit => HabitSchema.parse({ id: "h", name: "Чтение", ...p });
const logs = (...dates: string[]) => dates.map((date) => ({ habitId: "h", date }));

describe("habits", () => {
  it("toggleLog adds and removes", () => {
    const a = toggleLog([], "h", "2026-11-28");
    expect(isDone(a, "h", "2026-11-28")).toBe(true);
    expect(toggleLog(a, "h", "2026-11-28")).toEqual([]);
  });
  it("isScheduled by weekday", () => {
    const x = h({ days: [0, 2] });
    expect(isScheduled(x, "2026-11-23")).toBe(true); // Пн
    expect(isScheduled(x, "2026-11-24")).toBe(false);
    expect(isScheduled(h({ kind: "weekly" }), "2026-11-24")).toBe(true);
  });
  it("daily streak counts consecutive days", () => {
    expect(streak(h(), logs("2026-11-26", "2026-11-27", "2026-11-28"), "2026-11-28")).toBe(3);
  });
  it("streak not broken by today not yet done", () => {
    expect(streak(h(), logs("2026-11-26", "2026-11-27"), "2026-11-28")).toBe(2);
  });
  it("streak breaks on gap", () => {
    expect(streak(h(), logs("2026-11-25", "2026-11-27", "2026-11-28"), "2026-11-28")).toBe(2);
  });
  it("streak skips unscheduled days", () => {
    const x = h({ days: [0, 2, 4] }); // Пн Ср Пт
    expect(streak(x, logs("2026-11-23", "2026-11-25", "2026-11-27"), "2026-11-27")).toBe(3);
  });
  it("streak zero without logs", () => expect(streak(h(), [], "2026-11-28")).toBe(0));
  it("weekly streak by weeks", () => {
    const x = h({ kind: "weekly", timesPerWeek: 2 });
    const l = logs("2026-11-23", "2026-11-24", "2026-11-16", "2026-11-17");
    expect(weekCount(l, "h", "2026-11-26")).toBe(2);
    expect(streak(x, l, "2026-11-26")).toBe(2);
    expect(streak(x, logs("2026-11-16", "2026-11-17"), "2026-11-26")).toBe(1); // текущая неделя ещё не выполнена
  });
  it("completion percent", () => {
    const l = logs("2026-11-23", "2026-11-24", "2026-11-25");
    expect(completion(h(), l, "2026-11-23", "2026-11-29")).toEqual({ done: 3, planned: 7, percent: 43 });
    expect(completion(h({ days: [] }), l, "2026-11-23", "2026-11-29").percent).toBe(0);
  });
  it("weekly completion capped by plan", () => {
    const x = h({ kind: "weekly", timesPerWeek: 2 });
    expect(completion(x, logs("2026-11-23", "2026-11-24", "2026-11-25"), "2026-11-23", "2026-11-29")).toEqual(
      { done: 2, planned: 2, percent: 100 },
    );
  });
  it("periodRange", () => {
    expect(periodRange("week", "2026-11-28")).toEqual(["2026-11-23", "2026-11-29"]);
    expect(periodRange("month", "2026-02-10")).toEqual(["2026-02-01", "2026-02-28"]);
    expect(periodRange("year", "2026-02-10")).toEqual(["2026-01-01", "2026-12-31"]);
  });
  it("validates name", () => expect(HabitSchema.safeParse({ id: "1", name: " " }).success).toBe(false));
});
