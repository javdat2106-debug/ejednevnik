import { describe, expect, it } from "vitest";
import { AppDataSchema, SCHEMA_VERSION, emptyData } from "@/lib/schema";
import { CSV_EXPORTS, exportBackup, parseBackup, toCsv } from "@/lib/domain/backup";
import { TaskSchema } from "@/lib/schema";

describe("backup", () => {
  it("round-trips data", () => {
    const d = emptyData();
    d.tasks.push(TaskSchema.parse({ id: "1", title: "Тест", date: "2026-11-28" }));
    d.mission.purpose = "Жить достойно";
    const r = parseBackup(exportBackup(d, "2026-11-28T00:00:00Z"));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data.tasks[0].title).toBe("Тест");
      expect(r.data.mission.purpose).toBe("Жить достойно");
      expect(r.data.areas.length).toBe(10);
    }
  });
  it("rejects invalid JSON", () =>
    expect(parseBackup("{oops")).toEqual({ ok: false, error: expect.stringContaining("JSON") }));
  it("rejects foreign files", () => expect(parseBackup('{"hello":1}').ok).toBe(false));
  it("rejects newer schema version", () => {
    const r = parseBackup(
      JSON.stringify({ app: "strategy-diary", schemaVersion: SCHEMA_VERSION + 1, exportedAt: "x", data: {} }),
    );
    expect(r.ok).toBe(false);
  });
  it("rejects corrupted data with a readable path", () => {
    const r = parseBackup(
      JSON.stringify({
        app: "strategy-diary",
        schemaVersion: 1,
        exportedAt: "x",
        data: { tasks: [{ id: "1", title: "" }] },
      }),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain("tasks");
  });
  it("accepts minimal data and fills defaults", () => {
    const r = parseBackup(
      JSON.stringify({ app: "strategy-diary", schemaVersion: 1, exportedAt: "x", data: {} }),
    );
    expect(r.ok).toBe(true);
  });
  it("AppDataSchema defaults are independent objects", () => {
    const a = AppDataSchema.parse({}),
      b = AppDataSchema.parse({});
    a.tasks.push(TaskSchema.parse({ id: "1", title: "x" }));
    expect(b.tasks.length).toBe(0);
  });
  it("toCsv escapes quotes, commas and formula injection", () => {
    const csv = toCsv([{ a: 'He said "hi", ok', b: "=SUM(A1)" }], ["a", "b"]);
    expect(csv).toBe('a,b\n"He said ""hi"", ok",\'=SUM(A1)');
  });
  it("CSV exports produce headers", () => {
    const d = emptyData();
    d.tasks.push(TaskSchema.parse({ id: "1", title: "A,B" }));
    for (const k of Object.keys(CSV_EXPORTS))
      expect(CSV_EXPORTS[k](d).split("\n")[0].length).toBeGreaterThan(3);
    expect(CSV_EXPORTS.tasks(d)).toContain('"A,B"');
  });
});
