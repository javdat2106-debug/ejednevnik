"use client";
import { useState } from "react";
import { useData } from "@/lib/store";
import { addDays, formatDateRu, today, weekStart } from "@/lib/domain/dates";
import { getDay } from "@/lib/actions";
import { quadrantOf } from "@/lib/domain/tasks";
import { Button, Card, PageTitle } from "@/components/ui";
import { DateNav } from "@/components/DateNav";

export default function PrintPage() {
  const d = useData();
  const [date, setDate] = useState(today());
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart(date), i));
  return (
    <>
      <PageTitle
        title="Печатная версия"
        subtitle="Неделя в формате бумажного ежедневника"
        actions={
          <Button variant="primary" onClick={() => window.print()}>
            🖨 Печать
          </Button>
        }
      />
      <div className="mb-3">
        <DateNav date={date} onChange={setDate} step={7} />
      </div>
      {d.mission.purpose && <p className="serif italic mb-3">«{d.mission.purpose}»</p>}
      <div className="grid gap-3">
        {days.map((dt) => {
          const day = getDay(d, dt);
          const ts = d.tasks.filter((t) => t.date === dt);
          return (
            <Card key={dt}>
              <h2 className="font-semibold">
                {formatDateRu(dt, { weekday: "long", day: "numeric", month: "long" })}
              </h2>
              {day.morning.mainGoal && <p>⭐ {day.morning.mainGoal}</p>}
              <ul>
                {ts.map((t) => (
                  <li key={t.id}>
                    {t.status === "done" ? "☑" : "☐"} [{quadrantOf(t)}] {t.time && `${t.time} `}
                    {t.title}
                  </li>
                ))}
              </ul>
              {day.blocks.length > 0 && (
                <p className="text-sm">
                  {day.blocks.map((b) => `${b.start}–${b.end} ${b.title}`).join(" · ")}
                </p>
              )}
              {day.notes && <p className="text-sm whitespace-pre-wrap">📝 {day.notes}</p>}
              {ts.length === 0 && !day.notes && (
                <p className="text-sm" style={{ color: "var(--muted)" }}>
                  —
                </p>
              )}
            </Card>
          );
        })}
      </div>
    </>
  );
}
