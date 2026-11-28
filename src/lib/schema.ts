import { z } from "zod";

export const SCHEMA_VERSION = 1;
export const APP_ID = "strategy-diary";

export const CURRENCIES = ["UZS", "USD", "EUR", "TRY"] as const;
export type Currency = (typeof CURRENCIES)[number];
export const CurrencySchema = z.enum(CURRENCIES);

export const HORIZONS = ["life", "10y", "5y", "3y", "year", "quarter", "month", "week"] as const;
export type Horizon = (typeof HORIZONS)[number];
export const HorizonSchema = z.enum(HORIZONS);

const id = z.string().min(1);
const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Дата в формате ГГГГ-ММ-ДД");

export const AreaSchema = z.object({
  id,
  name: z.string().min(1),
  emoji: z.string().default("•"),
  color: z.string().default("#6b7280"),
});

export const MilestoneSchema = z.object({ id, title: z.string().min(1), done: z.boolean().default(false) });

export const GoalSchema = z.object({
  id,
  title: z.string().min(1, "Введите название цели"),
  description: z.string().default(""),
  reason: z.string().default(""),
  areaId: z.string().default(""),
  horizon: HorizonSchema,
  deadline: z.string().default(""),
  measurable: z.string().default(""),
  milestones: z.array(MilestoneSchema).default([]),
  resources: z.string().default(""),
  obstacles: z.string().default(""),
  progress: z.number().min(0).max(100).default(0),
  nextAction: z.string().default(""),
  parentId: z.string().default(""),
  status: z.enum(["active", "done", "paused"]).default("active"),
  createdAt: z.string().default(""),
});
export type Goal = z.infer<typeof GoalSchema>;

export const SubtaskSchema = z.object({ id, title: z.string().min(1), done: z.boolean().default(false) });
export const CommentSchema = z.object({ id, text: z.string(), at: z.string() });

export const TaskSchema = z.object({
  id,
  title: z.string().trim().min(1, "Введите название задачи"),
  description: z.string().default(""),
  date: z.string().default(""),
  time: z.string().default(""),
  duration: z.number().min(0).default(30),
  important: z.boolean().default(true),
  urgent: z.boolean().default(false),
  goalId: z.string().default(""),
  projectId: z.string().default(""),
  subtasks: z.array(SubtaskSchema).default([]),
  assignee: z.string().default(""),
  repeat: z.enum(["none", "daily", "weekly", "monthly"]).default("none"),
  status: z.enum(["todo", "done"]).default("todo"),
  comments: z.array(CommentSchema).default([]),
  doneAt: z.string().default(""),
  createdAt: z.string().default(""),
});
export type Task = z.infer<typeof TaskSchema>;

export const TimeBlockSchema = z.object({
  id,
  start: z.string(),
  end: z.string(),
  title: z.string(),
  kind: z.enum(["work", "meeting", "call", "errand", "personal", "family", "rest", "other"]).default("work"),
  taskId: z.string().default(""),
});
export type TimeBlock = z.infer<typeof TimeBlockSchema>;

export const DaySchema = z.object({
  morning: z
    .object({
      state: z.string().default(""),
      energy: z.number().min(1).max(10).default(5),
      intention: z.string().default(""),
      mainGoal: z.string().default(""),
      top3: z.array(z.string()).default(["", "", ""]),
      gratitude: z.string().default(""),
      quality: z.string().default(""),
    })
    .default({
      state: "",
      energy: 5,
      intention: "",
      mainGoal: "",
      top3: ["", "", ""],
      gratitude: "",
      quality: "",
    }),
  evening: z
    .object({
      done: z.string().default(""),
      advanced: z.string().default(""),
      undone: z.string().default(""),
      why: z.string().default(""),
      mistakes: z.string().default(""),
      learned: z.string().default(""),
      gratitude: z.string().default(""),
      improve: z.string().default(""),
      rating: z.number().min(0).max(10).default(0),
      saved: z.boolean().default(false),
    })
    .default({
      done: "",
      advanced: "",
      undone: "",
      why: "",
      mistakes: "",
      learned: "",
      gratitude: "",
      improve: "",
      rating: 0,
      saved: false,
    }),
  notes: z.string().default(""),
  blocks: z.array(TimeBlockSchema).default([]),
});
export type Day = z.infer<typeof DaySchema>;

export const ReviewSchema = z.object({
  goal: z.string().default(""),
  results: z.array(z.string()).default(["", "", ""]),
  projects: z.string().default(""),
  meetings: z.string().default(""),
  keyResults: z.string().default(""),
  checkpoints: z.string().default(""),
  analysis: z.string().default(""),
  undone: z.string().default(""),
  conclusions: z.string().default(""),
  priorities: z.string().default(""),
  nextPlan: z.string().default(""),
});
export type Review = z.infer<typeof ReviewSchema>;

export const HabitSchema = z.object({
  id,
  name: z.string().trim().min(1, "Введите название привычки"),
  kind: z.enum(["daily", "weekly"]).default("daily"),
  days: z.array(z.number().min(0).max(6)).default([0, 1, 2, 3, 4, 5, 6]), // 0 = Пн
  timesPerWeek: z.number().min(1).max(7).default(3),
  archived: z.boolean().default(false),
  createdAt: z.string().default(""),
});
export type Habit = z.infer<typeof HabitSchema>;
export const HabitLogSchema = z.object({ habitId: z.string(), date: dateStr });

export const SpiritDaySchema = z.object({
  prayers: z.array(z.boolean()).default([false, false, false, false, false]),
  quranPages: z.number().min(0).default(0),
  zikr: z.number().min(0).default(0),
  gratitude: z.string().default(""),
  goodDeeds: z.string().default(""),
  character: z.string().default(""),
  selfControl: z.number().min(0).max(10).default(0),
  reflection: z.string().default(""),
});
export type SpiritDay = z.infer<typeof SpiritDaySchema>;

export const HealthEntrySchema = z.object({
  id,
  date: dateStr,
  weight: z.number().positive().optional(),
  systolic: z.number().positive().optional(),
  diastolic: z.number().positive().optional(),
  sugar: z.number().positive().optional(),
  sleep: z.number().min(0).max(24).optional(),
  steps: z.number().min(0).optional(),
  distance: z.number().min(0).optional(),
  activity: z.string().default(""),
  food: z.string().default(""),
  feeling: z.string().default(""),
  meds: z.string().default(""),
});
export type HealthEntry = z.infer<typeof HealthEntrySchema>;

export const ProjectTaskSchema = z.object({
  id,
  title: z.string().min(1),
  status: z.enum(["todo", "doing", "done"]).default("todo"),
  assignee: z.string().default(""),
  due: z.string().default(""),
  subtasks: z.array(SubtaskSchema).default([]),
});
export type ProjectTask = z.infer<typeof ProjectTaskSchema>;

export const ProjectSchema = z.object({
  id,
  name: z.string().trim().min(1, "Введите название проекта"),
  description: z.string().default(""),
  goal: z.string().default(""),
  goalId: z.string().default(""),
  budget: z.number().min(0).default(0),
  currency: CurrencySchema.default("UZS"),
  start: z.string().default(""),
  end: z.string().default(""),
  stages: z.array(MilestoneSchema).default([]),
  people: z.string().default(""),
  tasks: z.array(ProjectTaskSchema).default([]),
  risks: z
    .array(z.object({ id, text: z.string(), level: z.enum(["low", "mid", "high"]).default("mid") }))
    .default([]),
  links: z.array(z.object({ id, title: z.string(), url: z.string() })).default([]),
  nextAction: z.string().default(""),
  status: z.enum(["planning", "active", "paused", "done"]).default("planning"),
});
export type Project = z.infer<typeof ProjectSchema>;

export const TransactionSchema = z.object({
  id,
  date: dateStr,
  type: z.enum(["income", "expense", "saving", "investment"]),
  amount: z.number().positive("Сумма должна быть больше нуля"),
  currency: CurrencySchema,
  category: z.string().default(""),
  note: z.string().default(""),
});
export type Transaction = z.infer<typeof TransactionSchema>;

export const DebtSchema = z.object({
  id,
  who: z.string().min(1),
  direction: z.enum(["owe", "owed"]),
  amount: z.number().positive(),
  currency: CurrencySchema,
  due: z.string().default(""),
  paid: z.boolean().default(false),
});
export const PlannedSchema = z.object({
  id,
  title: z.string().min(1),
  amount: z.number().positive(),
  currency: CurrencySchema,
  date: z.string().default(""),
  paid: z.boolean().default(false),
});
export const FinGoalSchema = z.object({
  id,
  title: z.string().min(1),
  target: z.number().positive(),
  current: z.number().min(0).default(0),
  currency: CurrencySchema,
});
export const BudgetSchema = z.object({
  id,
  category: z.string().min(1),
  limit: z.number().positive(),
  currency: CurrencySchema,
});

export const IdeaSchema = z.object({
  id,
  text: z.string().trim().min(1, "Введите текст"),
  kind: z
    .enum(["idea", "thought", "observation", "quote", "business", "project", "personal"])
    .default("idea"),
  tags: z.array(z.string()).default([]),
  createdAt: z.string().default(""),
  converted: z.string().default(""),
});
export type Idea = z.infer<typeof IdeaSchema>;

export const DASHBOARD_BLOCKS = [
  "mainGoal",
  "top3",
  "matrix",
  "schedule",
  "progress",
  "goals",
  "habits",
  "events",
  "projects",
  "quick",
] as const;
export type DashboardBlock = (typeof DASHBOARD_BLOCKS)[number];

export const SettingsSchema = z.object({
  theme: z.enum(["light", "dark", "classic"]).default("light"),
  fontSize: z.enum(["sm", "md", "lg"]).default("md"),
  lang: z.enum(["ru", "uz", "en", "tr"]).default("ru"),
  spiritEnabled: z.boolean().default(true),
  healthEnabled: z.boolean().default(true),
  setupDone: z.boolean().default(false),
  baseCurrency: CurrencySchema.default("UZS"),
  rates: z.record(z.string(), z.number().positive()).default({}), // 1 единица валюты = N базовой
  dashboard: z
    .array(z.object({ key: z.enum(DASHBOARD_BLOCKS), visible: z.boolean() }))
    .default(DASHBOARD_BLOCKS.map((key) => ({ key, visible: true }))),
});

export const AppDataSchema = z.object({
  schemaVersion: z.number().default(SCHEMA_VERSION),
  settings: SettingsSchema.default(SettingsSchema.parse({})),
  mission: z
    .object({
      who: z.string().default(""),
      becoming: z.string().default(""),
      purpose: z.string().default(""),
      legacy: z.string().default(""),
      principles: z.string().default(""),
    })
    .default({ who: "", becoming: "", purpose: "", legacy: "", principles: "" }),
  values: z.array(z.object({ id, name: z.string().min(1) })).default([]), // порядок = ранг
  areas: z.array(AreaSchema).default([]),
  wheel: z
    .array(z.object({ id, date: dateStr, scores: z.record(z.string(), z.number().min(1).max(10)) }))
    .default([]),
  goals: z.array(GoalSchema).default([]),
  tasks: z.array(TaskSchema).default([]),
  days: z.record(z.string(), DaySchema).default({}),
  reviews: z.record(z.string(), ReviewSchema).default({}),
  habits: z.array(HabitSchema).default([]),
  habitLogs: z.array(HabitLogSchema).default([]),
  spirit: z
    .object({
      goals: z.string().default(""),
      daily: z.record(z.string(), SpiritDaySchema).default({}),
      learnedNames: z.array(z.number()).default([]),
    })
    .default({ goals: "", daily: {}, learnedNames: [] }),
  health: z.array(HealthEntrySchema).default([]),
  projects: z.array(ProjectSchema).default([]),
  finance: z
    .object({
      transactions: z.array(TransactionSchema).default([]),
      debts: z.array(DebtSchema).default([]),
      planned: z.array(PlannedSchema).default([]),
      goals: z.array(FinGoalSchema).default([]),
      budgets: z.array(BudgetSchema).default([]),
    })
    .default({ transactions: [], debts: [], planned: [], goals: [], budgets: [] }),
  ideas: z.array(IdeaSchema).default([]),
});
export type AppData = z.infer<typeof AppDataSchema>;

export const BackupSchema = z.object({
  app: z.literal(APP_ID),
  schemaVersion: z.number().int().min(1),
  exportedAt: z.string(),
  data: z.unknown(),
});

export const DEFAULT_AREAS = [
  ["Духовность и вера", "🕌", "#7c6f9b"],
  ["Здоровье и долголетие", "🌿", "#4f9d69"],
  ["Семья и отношения", "👨‍👩‍👧", "#d26a7a"],
  ["Бизнес и предпринимательство", "💼", "#3b6ea5"],
  ["Финансы и капитал", "💰", "#c59a2b"],
  ["Образование и знания", "📚", "#2e8b8b"],
  ["Спорт и физическое развитие", "🏃", "#d9772b"],
  ["Самодисциплина и характер", "🧭", "#5a6b7d"],
  ["Отдых и увлечения", "🎨", "#9a6bb0"],
  ["Общественная деятельность", "🤝", "#6b8e23"],
] as const;

export function emptyData(): AppData {
  const d = AppDataSchema.parse({});
  d.areas = DEFAULT_AREAS.map(([name, emoji, color], i) => ({ id: `area-${i + 1}`, name, emoji, color }));
  return d;
}
