import { describe, expect, it } from "vitest";
import { GoalSchema, TaskSchema, type Goal } from "@/lib/schema";
import {
  canSetParent,
  descendants,
  goalChain,
  goalProgress,
  goalTree,
  removeGoal,
  rootGoal,
  tasksForGoal,
} from "@/lib/domain/goals";

const g = (id: string, parentId = "", p: Partial<Goal> = {}): Goal =>
  GoalSchema.parse({ id, title: id, horizon: "year", parentId, ...p });

describe("goals", () => {
  const life = g("life", "", { horizon: "life" });
  const year = g("year", "life", { horizon: "year", progress: 40 });
  const month = g("month", "year", { horizon: "month", progress: 80 });
  const all = [life, year, month];

  it("requires title", () =>
    expect(GoalSchema.safeParse({ id: "1", title: "", horizon: "year" }).success).toBe(false));
  it("chain climbs to root", () => {
    expect(goalChain("month", all).map((x) => x.id)).toEqual(["month", "year", "life"]);
    expect(rootGoal("month", all)?.id).toBe("life");
    expect(goalChain("nope", all)).toEqual([]);
  });
  it("chain survives cycles", () => {
    const a = g("a", "b"),
      b = g("b", "a");
    expect(goalChain("a", [a, b]).length).toBe(2);
  });
  it("progress from milestones", () => {
    const x = g("x", "", {
      milestones: [
        { id: "1", title: "a", done: true },
        { id: "2", title: "b", done: false },
        { id: "3", title: "c", done: false },
        { id: "4", title: "d", done: true },
      ],
    });
    expect(goalProgress(x, [x])).toBe(50);
  });
  it("progress from manual value and children average", () => {
    expect(goalProgress(month, all)).toBe(80);
    expect(goalProgress(year, all)).toBe(80); // среднее детей
    expect(goalProgress(life, all)).toBe(80);
  });
  it("canSetParent blocks cycles and lower levels", () => {
    expect(canSetParent("life", "month", all)).toBe(false); // цикл
    expect(canSetParent("year", "year", all)).toBe(false);
    expect(canSetParent("month", "life", all)).toBe(true);
    expect(canSetParent("life", "year", all)).toBe(false); // родитель ниже уровнем
    expect(canSetParent("year", "", all)).toBe(true);
  });
  it("descendants & tasksForGoal include sub-goals", () => {
    expect(
      descendants("life", all)
        .map((x) => x.id)
        .sort(),
    ).toEqual(["month", "year"]);
    const t1 = TaskSchema.parse({ id: "t1", title: "a", goalId: "month" });
    const t2 = TaskSchema.parse({ id: "t2", title: "b", goalId: "other" });
    expect(tasksForGoal("life", [t1, t2], all).map((t) => t.id)).toEqual(["t1"]);
  });
  it("removeGoal re-parents children", () => {
    const r = removeGoal(all, "year");
    expect(r.find((x) => x.id === "month")?.parentId).toBe("life");
    expect(r.length).toBe(2);
  });
  it("goalTree nests", () => {
    const t = goalTree(all);
    expect(t.length).toBe(1);
    expect(t[0].children[0].children[0].goal.id).toBe("month");
  });
});

import { blankGoal } from "@/components/goals";
describe("blankGoal (регрессия: форма новой цели не должна падать на пустом названии)", () => {
  it("returns an editable goal with empty title and given horizon", () => {
    const b = blankGoal("month", { parentId: "p" });
    expect(b.title).toBe("");
    expect(b.horizon).toBe("month");
    expect(b.parentId).toBe("p");
    expect(GoalSchema.safeParse(b).success).toBe(false); // сохранить пустую нельзя
  });
});
