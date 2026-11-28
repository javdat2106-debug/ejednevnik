import type { Project } from "../schema";
import { parseDate } from "./dates";

export function projectProgress(p: Project): number {
  if (p.tasks.length)
    return Math.round((p.tasks.filter((t) => t.status === "done").length / p.tasks.length) * 100);
  if (p.stages.length) return Math.round((p.stages.filter((s) => s.done).length / p.stages.length) * 100);
  return p.status === "done" ? 100 : 0;
}

export function timelineBar(p: Project, minDate: string, maxDate: string) {
  const min = parseDate(minDate).getTime();
  const span = Math.max(1, parseDate(maxDate).getTime() - min);
  const s = p.start ? parseDate(p.start).getTime() : min;
  const e = p.end ? parseDate(p.end).getTime() : parseDate(maxDate).getTime();
  const left = Math.min(98, Math.max(0, ((s - min) / span) * 100));
  const width = Math.max(2, Math.min(100 - left, ((Math.max(e, s) - s) / span) * 100));
  return { left, width };
}

export function projectsAnalytics(ps: Project[]) {
  const byStatus = { planning: 0, active: 0, paused: 0, done: 0 };
  let budget: Record<string, number> = {};
  let highRisks = 0;
  for (const p of ps) {
    byStatus[p.status]++;
    budget = { ...budget, [p.currency]: (budget[p.currency] ?? 0) + p.budget };
    highRisks += p.risks.filter((r) => r.level === "high").length;
  }
  const avg = ps.length ? Math.round(ps.reduce((s, p) => s + projectProgress(p), 0) / ps.length) : 0;
  return { byStatus, budget, highRisks, avg, total: ps.length };
}
