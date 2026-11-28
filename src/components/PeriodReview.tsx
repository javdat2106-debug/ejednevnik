"use client";
import { useState } from "react";
import { useData, update } from "@/lib/store";
import { ReviewSchema, type Review } from "@/lib/schema";
import {
  addDays,
  addMonths,
  formatDateRu,
  isInPeriod,
  monthKey,
  quarterKey,
  today,
  weekStart,
  yearKey,
} from "@/lib/domain/dates";
import { goalProgress, HORIZON_LABEL } from "@/lib/domain/goals";
import { quadrantTimeShare } from "@/lib/domain/tasks";
import { Button, Card, Empty, Field, Input, Progress, Textarea } from "./ui";
import { DateNav } from "./DateNav";

export type Kind = "week" | "month" | "quarter" | "year";
const TITLE: Record<Kind, string> = { week: "Неделя", month: "Месяц", quarter: "Квартал", year: "Год" };
const HORIZON: Record<Kind, "week" | "month" | "quarter" | "year"> = {
  week: "week",
  month: "month",
  quarter: "quarter",
  year: "year",
};

export function reviewKey(kind: Kind, ref: string): string {
  return kind === "week"
    ? `week:${weekStart(ref)}`
    : kind === "month"
      ? `month:${monthKey(ref)}`
      : kind === "quarter"
        ? `quarter:${quarterKey(ref)}`
        : `year:${yearKey(ref)}`;
}
function shift(kind: Kind, ref: string, n: number) {
  return kind === "week"
    ? addDays(ref, 7 * n)
    : kind === "month"
      ? addMonths(ref, n)
      : kind === "quarter"
        ? addMonths(ref, 3 * n)
        : addMonths(ref, 12 * n);
}

export function PeriodReview({ kind }: { kind: Kind }) {
  const d = useData();
  const [ref, setRef] = useState(today());
  const key = reviewKey(kind, ref);
  const r: Review = d.reviews[key] ?? ReviewSchema.parse({});
  const set = (fn: (r: Review) => void) =>
    update((x) => {
      const cur = x.reviews[key] ?? ReviewSchema.parse({});
      fn(cur);
      x.reviews[key] = cur;
    });
  const nextKey = reviewKey(kind, shift(kind, ref, 1));

  const inP = d.tasks.filter((t) => isInPeriod(t.date, kind, ref));
  const done = inP.filter((t) => t.status === "done");
  const undone = inP.filter((t) => t.status !== "done");
  const pct = inP.length ? Math.round((done.length / inP.length) * 100) : 0;
  const goals = d.goals.filter(
    (g) => g.horizon === HORIZON[kind] || (kind === "year" && g.horizon === "year"),
  );
  const share = quadrantTimeShare(d.tasks, kind, ref);
  const ratings = Object.entries(d.days)
    .filter(([dt, v]) => isInPeriod(dt, kind, ref) && v.evening.rating > 0)
    .map(([, v]) => v.evening.rating);
  const avg = ratings.length ? (ratings.reduce((s, n) => s + n, 0) / ratings.length).toFixed(1) : "—";
  const byArea = d.areas
    .map((a) => ({ a, n: inP.filter((t) => d.goals.find((g) => g.id === t.goalId)?.areaId === a.id) }))
    .filter((x) => x.n.length);

  return (
    <div className="grid gap-4" data-testid={`review-${kind}`}>
      <DateNav date={ref} onChange={setRef} step={kind === "week" ? 7 : 1} />
      <Card>
        <h2 className="text-lg font-semibold">{TITLE[kind]}: итоги в цифрах</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-3 text-center">
          <div>
            <div className="text-2xl serif">{inP.length}</div>
            <div className="text-xs">задач</div>
          </div>
          <div>
            <div className="text-2xl serif" style={{ color: "var(--ok)" }}>
              {done.length}
            </div>
            <div className="text-xs">выполнено</div>
          </div>
          <div>
            <div className="text-2xl serif" style={{ color: "var(--danger)" }}>
              {undone.length}
            </div>
            <div className="text-xs">не выполнено</div>
          </div>
          <div>
            <div className="text-2xl serif">{avg}</div>
            <div className="text-xs">средняя оценка дня</div>
          </div>
        </div>
        <Progress value={pct} label="Выполнение плана" />
        <p className="text-sm mt-1">
          Выполнение плана: {pct}% · Доля времени на квадрант B: {share.share.B}%
        </p>
        {undone.length > 0 && (
          <details className="mt-2">
            <summary className="cursor-pointer text-sm">Невыполненные ({undone.length})</summary>
            <ul className="list-disc pl-5 text-sm">
              {undone.map((t) => (
                <li key={t.id}>
                  {t.title}{" "}
                  <span style={{ color: "var(--muted)" }}>
                    ({formatDateRu(t.date, { day: "numeric", month: "short" })})
                  </span>
                </li>
              ))}
            </ul>
          </details>
        )}
      </Card>
      <Card>
        <h2 className="text-lg font-semibold mb-2">Цели периода и динамика</h2>
        {goals.length === 0 ? (
          <Empty>Нет целей уровня «{HORIZON_LABEL[HORIZON[kind]]}». Добавьте в разделе «Цели».</Empty>
        ) : (
          goals.map((g) => (
            <div key={g.id} className="mb-2">
              <div className="flex justify-between text-sm">
                <span>{g.title}</span>
                <span>{goalProgress(g, d.goals)}%</span>
              </div>
              <Progress value={goalProgress(g, d.goals)} label={g.title} />
            </div>
          ))
        )}
        {byArea.length > 0 && (
          <div className="mt-3 text-sm">
            <b>Задачи по направлениям:</b>{" "}
            {byArea.map((x) => `${x.a.emoji} ${x.a.name}: ${x.n.length}`).join(" · ")}
          </div>
        )}
      </Card>
      <Card>
        <h2 className="text-lg font-semibold mb-2">Планирование</h2>
        <Field label={kind === "week" ? "Главная цель недели" : "Основные цели периода"}>
          <Input value={r.goal} onChange={(e) => set((x) => void (x.goal = e.target.value))} />
        </Field>
        {[0, 1, 2].map((i) => (
          <Field key={i} label={`Главный результат ${i + 1}`}>
            <Input
              value={r.results[i] ?? ""}
              onChange={(e) =>
                set((x) => {
                  const a = [...x.results];
                  while (a.length < 3) a.push("");
                  a[i] = e.target.value;
                  x.results = a;
                })
              }
            />
          </Field>
        ))}
        {kind === "week" ? (
          <>
            <Field label="Приоритетные проекты">
              <Textarea value={r.projects} onChange={(e) => set((x) => void (x.projects = e.target.value))} />
            </Field>
            <Field label="Важные встречи">
              <Textarea value={r.meetings} onChange={(e) => set((x) => void (x.meetings = e.target.value))} />
            </Field>
          </>
        ) : (
          <>
            <Field label="Ключевые результаты">
              <Textarea
                value={r.keyResults}
                onChange={(e) => set((x) => void (x.keyResults = e.target.value))}
              />
            </Field>
            <Field label="Контрольные точки">
              <Textarea
                value={r.checkpoints}
                onChange={(e) => set((x) => void (x.checkpoints = e.target.value))}
              />
            </Field>
            <Field label="Пересмотр приоритетов">
              <Textarea
                value={r.priorities}
                onChange={(e) => set((x) => void (x.priorities = e.target.value))}
              />
            </Field>
          </>
        )}
      </Card>
      <Card>
        <h2 className="text-lg font-semibold mb-2">Анализ</h2>
        <Field label="Что получилось">
          <Textarea value={r.analysis} onChange={(e) => set((x) => void (x.analysis = e.target.value))} />
        </Field>
        <Field label="Анализ невыполненного и ошибок">
          <Textarea value={r.undone} onChange={(e) => set((x) => void (x.undone = e.target.value))} />
        </Field>
        <Field label="Выводы">
          <Textarea
            value={r.conclusions}
            onChange={(e) => set((x) => void (x.conclusions = e.target.value))}
          />
        </Field>
        <Field label="План следующего периода">
          <Textarea value={r.nextPlan} onChange={(e) => set((x) => void (x.nextPlan = e.target.value))} />
        </Field>
        <Button
          size="sm"
          onClick={() =>
            update((x) => {
              const nx = x.reviews[nextKey] ?? ReviewSchema.parse({});
              if (!nx.goal) nx.goal = r.nextPlan.split("\n")[0] ?? "";
              x.reviews[nextKey] = nx;
              setRef(shift(kind, ref, 1));
            })
          }
        >
          Перейти к следующему периоду →
        </Button>
      </Card>
    </div>
  );
}
