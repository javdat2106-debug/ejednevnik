import type { Goal, Horizon, Task } from "../schema";
import { HORIZONS } from "../schema";

export const HORIZON_LABEL: Record<Horizon, string> = {
  life: "Глобальная цель жизни",
  "10y": "Цель на 10 лет",
  "5y": "Цель на 5 лет",
  "3y": "Цель на 3 года",
  year: "Цель на год",
  quarter: "Цель на квартал",
  month: "Цель на месяц",
  week: "Цель на неделю",
};

export function goalProgress(goal: Goal, all: Goal[], depth = 0): number {
  if (goal.milestones.length) {
    return Math.round((goal.milestones.filter((m) => m.done).length / goal.milestones.length) * 100);
  }
  const children = all.filter((g) => g.parentId === goal.id);
  if (children.length && depth < 12) {
    return Math.round(children.reduce((s, c) => s + goalProgress(c, all, depth + 1), 0) / children.length);
  }
  return goal.progress;
}

/** Цепочка от цели к корню: [цель, родитель, …, глобальная]. Защита от циклов. */
export function goalChain(goalId: string, all: Goal[]): Goal[] {
  const chain: Goal[] = [];
  const seen = new Set<string>();
  let cur = all.find((g) => g.id === goalId);
  while (cur && !seen.has(cur.id)) {
    chain.push(cur);
    seen.add(cur.id);
    cur = cur.parentId ? all.find((g) => g.id === cur!.parentId) : undefined;
  }
  return chain;
}

export function rootGoal(goalId: string, all: Goal[]): Goal | undefined {
  const c = goalChain(goalId, all);
  return c[c.length - 1];
}

/** Можно ли назначить parentId (без циклов, родитель — не ниже уровнем). */
export function canSetParent(goalId: string, parentId: string, all: Goal[]): boolean {
  if (!parentId) return true;
  if (parentId === goalId) return false;
  if (goalChain(parentId, all).some((g) => g.id === goalId)) return false;
  const g = all.find((x) => x.id === goalId);
  const p = all.find((x) => x.id === parentId);
  if (!g || !p) return true;
  return HORIZONS.indexOf(p.horizon) <= HORIZONS.indexOf(g.horizon);
}

export function descendants(goalId: string, all: Goal[]): Goal[] {
  const out: Goal[] = [];
  const walk = (id: string, seen: Set<string>) => {
    for (const g of all.filter((x) => x.parentId === id)) {
      if (seen.has(g.id)) continue;
      seen.add(g.id);
      out.push(g);
      walk(g.id, seen);
    }
  };
  walk(goalId, new Set([goalId]));
  return out;
}

export function tasksForGoal(goalId: string, tasks: Task[], all: Goal[]): Task[] {
  const ids = new Set([goalId, ...descendants(goalId, all).map((g) => g.id)]);
  return tasks.filter((t) => ids.has(t.goalId));
}

export function removeGoal(goals: Goal[], goalId: string): Goal[] {
  // дочерние цели переподчиняются родителю удаляемой
  const target = goals.find((g) => g.id === goalId);
  return goals
    .filter((g) => g.id !== goalId)
    .map((g) => (g.parentId === goalId ? { ...g, parentId: target?.parentId ?? "" } : g));
}

export interface GoalNode {
  goal: Goal;
  children: GoalNode[];
}
export function goalTree(all: Goal[]): GoalNode[] {
  const ids = new Set(all.map((g) => g.id));
  const build = (parent: string, seen: Set<string>): GoalNode[] =>
    all
      .filter((g) => (parent ? g.parentId === parent : !g.parentId || !ids.has(g.parentId)))
      .filter((g) => !seen.has(g.id))
      .map((g) => ({ goal: g, children: build(g.id, new Set([...seen, g.id])) }));
  return build("", new Set());
}
