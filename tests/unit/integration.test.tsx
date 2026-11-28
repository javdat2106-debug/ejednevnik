import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent, cleanup, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { act } from "react";

async function fresh() {
  vi.resetModules();
  const store = (await import("@/lib/store")).store;
  const actions = await import("@/lib/actions");
  await store.init();
  return { store, actions };
}

beforeEach(async () => {
  cleanup();
  const { clearAll } = await import("@/lib/storage");
  await clearAll();
});

describe("store + IndexedDB", () => {
  it("persists data across a simulated reload", async () => {
    const a = await fresh();
    a.actions.addTask({ title: "Купить книгу", important: true, urgent: false });
    a.store.update((d) => void (d.mission.purpose = "Миссия"));
    await a.store.flush();
    const b = await fresh();
    const d = b.store.getSnapshot();
    expect(d.tasks.map((t) => t.title)).toEqual(["Купить книгу"]);
    expect(d.mission.purpose).toBe("Миссия");
  });
  it("starts with default areas when storage is empty", async () => {
    const a = await fresh();
    expect(a.store.getSnapshot().areas.length).toBe(10);
  });
  it("ignores corrupted stored data instead of crashing", async () => {
    const { saveRaw } = await import("@/lib/storage");
    await saveRaw({ tasks: "not-an-array" });
    const a = await fresh();
    expect(a.store.getSnapshot().tasks).toEqual([]);
    expect(a.store.ready).toBe(true);
  });
});

describe("actions", () => {
  it("rejects empty task title", async () => {
    const { actions, store } = await fresh();
    expect(actions.addTask({ title: "  " })).toBeNull();
    expect(store.getSnapshot().tasks.length).toBe(0);
  });
  it("move between quadrants updates flags", async () => {
    const { actions, store } = await fresh();
    const t = actions.addTask({ title: "x", important: true, urgent: true })!;
    actions.moveTask(t.id, "D");
    const got = store.getSnapshot().tasks[0];
    expect([got.important, got.urgent]).toEqual([false, false]);
  });
  it("completing repeating task spawns next day", async () => {
    const { actions, store } = await fresh();
    const t = actions.addTask({ title: "Зарядка", date: "2026-11-28", repeat: "daily" })!;
    actions.toggleTask(t.id);
    const ts = store.getSnapshot().tasks;
    expect(ts.length).toBe(2);
    expect(ts.find((x) => x.id !== t.id)?.date).toBe("2026-11-29");
  });
  it("carry over moves selected tasks and updates day progress", async () => {
    const { actions, store } = await fresh();
    const { dayProgress } = await import("@/lib/domain/tasks");
    const a = actions.addTask({ title: "a", date: "2026-11-28" })!;
    actions.addTask({ title: "b", date: "2026-11-28" });
    actions.carryOver([a.id], "2026-11-29");
    const d = store.getSnapshot();
    expect(dayProgress(d.tasks, "2026-11-28").total).toBe(1);
    expect(dayProgress(d.tasks, "2026-11-29").total).toBe(1);
  });
  it("deleting a goal unlinks tasks and re-parents sub-goals", async () => {
    const { actions, store } = await fresh();
    const { GoalSchema } = await import("@/lib/schema");
    actions.saveGoal(GoalSchema.parse({ id: "g1", title: "G1", horizon: "life" }));
    actions.saveGoal(GoalSchema.parse({ id: "g2", title: "G2", horizon: "year", parentId: "g1" }));
    actions.addTask({ title: "t", goalId: "g1" });
    actions.deleteGoal("g1");
    const d = store.getSnapshot();
    expect(d.goals.map((g) => g.id)).toEqual(["g2"]);
    expect(d.goals[0].parentId).toBe("");
    expect(d.tasks[0].goalId).toBe("");
  });
  it("patchDay stores evening review", async () => {
    const { actions, store } = await fresh();
    actions.patchDay("2026-11-28", (d) => void (d.evening.rating = 8));
    expect(store.getSnapshot().days["2026-11-28"].evening.rating).toBe(8);
  });
});

describe("Matrix component", () => {
  it("moves a task with keyboard-accessible buttons and confirms D clearing", async () => {
    const { actions, store } = await fresh();
    const { Matrix } = await import("@/components/tasks");
    const { useData } = await import("@/lib/store");
    actions.addTask({ title: "Срочный отчёт", important: true, urgent: true, date: "2026-11-28" });
    function Host() {
      const d = useData();
      return <Matrix tasks={d.tasks} onEdit={() => {}} />;
    }
    render(<Host />);
    const qa = screen.getByTestId("quadrant-A");
    expect(within(qa).getByText("Срочный отчёт")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /в квадрант D/ }));
    expect(within(screen.getByTestId("quadrant-D")).getByText("Срочный отчёт")).toBeInTheDocument();
    // D не очищается без подтверждения
    await userEvent.click(screen.getByRole("button", { name: /Очистить квадрант D/ }));
    expect(store.getSnapshot().tasks.length).toBe(1);
    await userEvent.click(screen.getByRole("button", { name: "Отмена" }));
    expect(store.getSnapshot().tasks.length).toBe(1);
    await userEvent.click(screen.getByRole("button", { name: /Очистить квадрант D/ }));
    await userEvent.click(screen.getByRole("button", { name: /Да, удалить все/ }));
    expect(store.getSnapshot().tasks.length).toBe(0);
  });
  it("supports drag and drop between quadrants", async () => {
    const { actions } = await fresh();
    const { Matrix } = await import("@/components/tasks");
    const { useData } = await import("@/lib/store");
    const t = actions.addTask({ title: "Перетащить", important: false, urgent: false, date: "2026-11-28" })!;
    function Host() {
      const d = useData();
      return <Matrix tasks={d.tasks} onEdit={() => {}} />;
    }
    render(<Host />);
    const data: Record<string, string> = { "text/plain": t.id };
    await act(async () => {
      fireEvent.drop(screen.getByTestId("quadrant-B"), { dataTransfer: { getData: (k: string) => data[k] } });
    });
    expect(within(screen.getByTestId("quadrant-B")).getByText("Перетащить")).toBeInTheDocument();
  });
});

describe("аварийное сохранение при закрытии вкладки", () => {
  it("восстанавливает правку, не успевшую попасть в IndexedDB", async () => {
    const a = await fresh();
    a.actions.addTask({ title: "Не потерять" });
    a.store.emergencySave(); // pagehide до срабатывания debounce
    const b = await fresh(); // «новая загрузка», IndexedDB ещё пуст
    expect(b.store.getSnapshot().tasks.map((t) => t.title)).toEqual(["Не потерять"]);
  });
});
