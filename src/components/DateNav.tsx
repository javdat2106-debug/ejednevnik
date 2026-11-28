"use client";
import { addDays, formatDateRu, today } from "@/lib/domain/dates";
import { Button, Input } from "./ui";

export function DateNav({
  date,
  onChange,
  step = 1,
}: {
  date: string;
  onChange: (d: string) => void;
  step?: number;
}) {
  return (
    <div className="flex gap-2 items-center flex-wrap no-print">
      <Button size="sm" aria-label="Предыдущий период" onClick={() => onChange(addDays(date, -step))}>
        ←
      </Button>
      <Input
        type="date"
        aria-label="Дата"
        value={date}
        onChange={(e) => e.target.value && onChange(e.target.value)}
        style={{ width: "10.5rem" }}
      />
      <Button size="sm" aria-label="Следующий период" onClick={() => onChange(addDays(date, step))}>
        →
      </Button>
      <Button size="sm" onClick={() => onChange(today())}>
        Сегодня
      </Button>
      <span className="text-sm" style={{ color: "var(--muted)" }}>
        {formatDateRu(date, { weekday: "long", day: "numeric", month: "long" })}
      </span>
    </div>
  );
}
