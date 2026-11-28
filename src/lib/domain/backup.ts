import { APP_ID, AppDataSchema, BackupSchema, SCHEMA_VERSION, type AppData } from "../schema";

export function exportBackup(data: AppData, now = new Date().toISOString()): string {
  return JSON.stringify({ app: APP_ID, schemaVersion: SCHEMA_VERSION, exportedAt: now, data }, null, 2);
}

export type ImportResult = { ok: true; data: AppData } | { ok: false; error: string };

export function migrate(raw: unknown, fromVersion: number): unknown {
  // Пока единственная версия формата. Здесь добавляются миграции v1→v2 и т.д.
  void fromVersion;
  return raw;
}

export function parseBackup(text: string): ImportResult {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: "Файл не является корректным JSON." };
  }
  const head = BackupSchema.safeParse(json);
  if (!head.success) return { ok: false, error: "Это не резервная копия «Стратегии жизни»." };
  if (head.data.schemaVersion > SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Версия формата ${head.data.schemaVersion} новее поддерживаемой (${SCHEMA_VERSION}). Обновите приложение.`,
    };
  }
  const migrated = migrate(head.data.data, head.data.schemaVersion);
  const parsed = AppDataSchema.safeParse(migrated);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return { ok: false, error: `Данные повреждены: ${first.path.join(".")} — ${first.message}` };
  }
  return { ok: true, data: { ...parsed.data, schemaVersion: SCHEMA_VERSION } };
}

const esc = (v: unknown) => {
  let s = v === undefined || v === null ? "" : String(v);
  if (/^[=+\-@]/.test(s)) s = "'" + s; // защита от CSV-инъекций в Excel
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export function toCsv(rows: Record<string, unknown>[], columns?: string[]): string {
  const cols = columns ?? Array.from(new Set(rows.flatMap((r) => Object.keys(r))));
  return [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
}

export const CSV_EXPORTS: Record<string, (d: AppData) => string> = {
  tasks: (d) =>
    toCsv(
      d.tasks.map((t) => ({
        id: t.id,
        title: t.title,
        date: t.date,
        time: t.time,
        duration: t.duration,
        important: t.important,
        urgent: t.urgent,
        status: t.status,
        goalId: t.goalId,
        assignee: t.assignee,
      })),
      ["id", "title", "date", "time", "duration", "important", "urgent", "status", "goalId", "assignee"],
    ),
  finance: (d) =>
    toCsv(d.finance.transactions as unknown as Record<string, unknown>[], [
      "id",
      "date",
      "type",
      "amount",
      "currency",
      "category",
      "note",
    ]),
  health: (d) =>
    toCsv(d.health as unknown as Record<string, unknown>[], [
      "id",
      "date",
      "weight",
      "systolic",
      "diastolic",
      "sugar",
      "sleep",
      "steps",
      "distance",
      "activity",
      "feeling",
      "meds",
    ]),
  habits: (d) =>
    toCsv(
      d.habitLogs.map((l) => ({
        habit: d.habits.find((h) => h.id === l.habitId)?.name ?? l.habitId,
        date: l.date,
      })),
      ["habit", "date"],
    ),
  goals: (d) =>
    toCsv(
      d.goals.map((g) => ({
        id: g.id,
        title: g.title,
        horizon: g.horizon,
        deadline: g.deadline,
        progress: g.progress,
        status: g.status,
      })),
      ["id", "title", "horizon", "deadline", "progress", "status"],
    ),
};
