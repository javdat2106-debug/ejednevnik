import { describe, expect, it } from "vitest";
import { ProjectSchema, type Project } from "@/lib/schema";
import { projectProgress, projectsAnalytics, timelineBar } from "@/lib/domain/projects";

const p = (x: Partial<Project> = {}): Project => ProjectSchema.parse({ id: "p", name: "P", ...x });
const t = (status: "todo" | "doing" | "done") => ({
  id: Math.random().toString(),
  title: "t",
  status,
  assignee: "",
  due: "",
  subtasks: [],
});

describe("projects", () => {
  it("progress from tasks, then stages, then status", () => {
    expect(projectProgress(p({ tasks: [t("done"), t("todo"), t("doing"), t("done")] }))).toBe(50);
    expect(
      projectProgress(
        p({
          stages: [
            { id: "1", title: "a", done: true },
            { id: "2", title: "b", done: false },
          ],
        }),
      ),
    ).toBe(50);
    expect(projectProgress(p({ status: "done" }))).toBe(100);
    expect(projectProgress(p())).toBe(0);
  });
  it("requires name", () => expect(ProjectSchema.safeParse({ id: "1", name: " " }).success).toBe(false));
  it("timelineBar within 0..100", () => {
    const b = timelineBar(p({ start: "2026-01-01", end: "2026-01-11" }), "2026-01-01", "2026-01-21");
    expect(b.left).toBe(0);
    expect(Math.round(b.width)).toBe(50);
    const c = timelineBar(p({ start: "2026-01-21", end: "" }), "2026-01-01", "2026-01-21");
    expect(c.left + c.width).toBeLessThanOrEqual(100);
  });
  it("analytics aggregates", () => {
    const a = projectsAnalytics([
      p({ status: "active", budget: 100, currency: "USD", risks: [{ id: "r", text: "x", level: "high" }] }),
      p({ status: "done", budget: 50, currency: "USD", stages: [{ id: "1", title: "a", done: true }] }),
      p({ budget: 10, currency: "UZS" }),
    ]);
    expect(a.total).toBe(3);
    expect(a.byStatus.active).toBe(1);
    expect(a.budget).toEqual({ USD: 150, UZS: 10 });
    expect(a.highRisks).toBe(1);
    expect(projectsAnalytics([]).avg).toBe(0);
  });
});
