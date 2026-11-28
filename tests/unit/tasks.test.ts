import { describe, expect, it } from "vitest";
import { TaskSchema, type Task } from "@/lib/schema";
import {
  completeWithRepeat,
  dayProgress,
  flagsFor,
  groupByQuadrant,
  moveToQuadrant,
  nextOccurrence,
  quadrantOf,
  quadrantTimeShare,
  rescheduleTasks,
  subtaskProgress,
  toggleDone,
  unfinishedOn,
} from "@/lib/domain/tasks";

const mk = (p: Partial<Task> = {}): Task =>
  TaskSchema.parse({ id: Math.random().toString(), title: "t", date: "2026-11-28", ...p });

describe("quadrants", () => {
  it("classifies", () => {
    expect(quadrantOf({ important: true, urgent: true })).toBe("A");
    expect(quadrantOf({ important: true, urgent: false })).toBe("B");
    expect(quadrantOf({ important: false, urgent: true })).toBe("C");
    expect(quadrantOf({ important: false, urgent: false })).toBe("D");
  });
  it("flagsFor is inverse of quadrantOf", () => {
    for (const q of ["A", "B", "C", "D"] as const) expect(quadrantOf(flagsFor(q))).toBe(q);
  });
  it("moveToQuadrant changes flags only", () => {
    const t = mk({ title: "x" });
    const m = moveToQuadrant(t, "C");
    expect(quadrantOf(m)).toBe("C");
    expect(m.title).toBe("x");
  });
  it("groupByQuadrant", () => {
    const g = groupByQuadrant([
      mk({ important: true, urgent: true }),
      mk({ important: false, urgent: false }),
      mk({ important: false, urgent: false }),
    ]);
    expect([g.A.length, g.B.length, g.C.length, g.D.length]).toEqual([1, 0, 0, 2]);
  });
});

describe("task lifecycle", () => {
  it("validates title", () => {
    expect(TaskSchema.safeParse({ id: "1", title: "   " }).success).toBe(false);
    expect(TaskSchema.safeParse({ id: "1", title: "Ok" }).success).toBe(true);
  });
  it("toggleDone sets and clears doneAt", () => {
    const d = toggleDone(mk(), "NOW");
    expect(d.status).toBe("done");
    expect(d.doneAt).toBe("NOW");
    const u = toggleDone(d);
    expect(u.status).toBe("todo");
    expect(u.doneAt).toBe("");
  });
  it("nextOccurrence", () => {
    expect(nextOccurrence(mk({ repeat: "none" }))).toBeNull();
    expect(nextOccurrence(mk({ repeat: "daily" }))).toBe("2026-11-29");
    expect(nextOccurrence(mk({ repeat: "weekly" }))).toBe("2026-12-05");
    expect(nextOccurrence(mk({ repeat: "monthly" }))).toBe("2026-12-28");
    expect(nextOccurrence(mk({ repeat: "daily", date: "" }))).toBeNull();
  });
  it("completeWithRepeat creates next instance with reset subtasks", () => {
    const t = mk({ repeat: "daily", subtasks: [{ id: "s", title: "s", done: true }] });
    const { done, next } = completeWithRepeat(t, "new");
    expect(done.status).toBe("done");
    expect(next?.id).toBe("new");
    expect(next?.date).toBe("2026-11-29");
    expect(next?.subtasks[0].done).toBe(false);
    expect(next?.status).toBe("todo");
  });
  it("un-completing does not spawn next", () => {
    expect(completeWithRepeat(mk({ repeat: "daily", status: "done" }), "n").next).toBeNull();
    expect(completeWithRepeat(mk(), "n").next).toBeNull();
  });
  it("unfinishedOn + rescheduleTasks", () => {
    const a = mk({ id: "a" }),
      b = mk({ id: "b", status: "done" }),
      c = mk({ id: "c", date: "2026-11-29" });
    expect(unfinishedOn([a, b, c], "2026-11-28").map((t) => t.id)).toEqual(["a"]);
    const r = rescheduleTasks([a, b, c], ["a"], "2026-11-29");
    expect(r.find((t) => t.id === "a")?.date).toBe("2026-11-29");
    expect(r.find((t) => t.id === "b")?.date).toBe("2026-11-28");
  });
  it("subtaskProgress", () => {
    expect(subtaskProgress(mk())).toBe(0);
    expect(subtaskProgress(mk({ status: "done" }))).toBe(100);
    expect(
      subtaskProgress(
        mk({
          subtasks: [
            { id: "1", title: "a", done: true },
            { id: "2", title: "b", done: false },
          ],
        }),
      ),
    ).toBe(50);
  });
  it("dayProgress", () => {
    expect(dayProgress([], "2026-11-28")).toEqual({ total: 0, done: 0, percent: 0 });
    expect(
      dayProgress(
        [mk(), mk({ status: "done" }), mk({ status: "done" }), mk({ date: "2026-01-01" })],
        "2026-11-28",
      ),
    ).toEqual({ total: 3, done: 2, percent: 67 });
  });
  it("quadrantTimeShare computes B share", () => {
    const tasks = [
      mk({ important: true, urgent: false, duration: 60 }),
      mk({ important: true, urgent: true, duration: 30 }),
      mk({ important: false, urgent: false, duration: 30 }),
      mk({ date: "2025-01-01", duration: 999 }),
    ];
    const s = quadrantTimeShare(tasks, "week", "2026-11-28");
    expect(s.total).toBe(120);
    expect(s.share.B).toBe(50);
    expect(s.share.A).toBe(25);
    expect(quadrantTimeShare([], "week", "2026-11-28").share.B).toBe(0);
  });
});
