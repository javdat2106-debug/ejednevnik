"use client";
import { useState } from "react";
import { useData, update } from "@/lib/store";
import { SpiritDaySchema, type SpiritDay } from "@/lib/schema";
import { today } from "@/lib/domain/dates";
import { NAMES_99 } from "@/lib/names99";
import { Card, Field, Input, PageTitle, Stars, Textarea, Button, Empty } from "@/components/ui";
import { DateNav } from "@/components/DateNav";

const PRAYERS = ["Фаджр", "Зухр", "Аср", "Магриб", "Иша"];

export default function SpiritPage() {
  const d = useData();
  const [date, setDate] = useState(today());
  const [q, setQ] = useState("");
  const day = d.spirit.daily[date] ?? SpiritDaySchema.parse({});
  const patch = (fn: (s: SpiritDay) => void) =>
    update((x) => {
      const s = x.spirit.daily[date] ?? SpiritDaySchema.parse({});
      fn(s);
      x.spirit.daily[date] = s;
    });
  const learned = new Set(d.spirit.learnedNames);
  if (!d.settings.spiritEnabled)
    return (
      <>
        <PageTitle title="Духовный дневник" />
        <Card>
          <Empty>Раздел отключён. Включите его в «Настройках».</Empty>
        </Card>
      </>
    );
  const nameOfDay = NAMES_99[(Number(date.slice(8)) + Number(date.slice(5, 7)) * 3) % 99];
  const list = NAMES_99.map((n, i) => ({ n, i })).filter(({ n }) =>
    (n[0] + n[1]).toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <>
      <PageTitle
        title="Духовный дневник"
        subtitle="Раздел опциональный, данные хранятся только на вашем устройстве"
      />
      <div className="mb-3">
        <DateNav date={date} onChange={setDate} />
      </div>
      <div className="grid gap-4">
        <Card>
          <h2 className="font-semibold mb-2">Духовные цели</h2>
          <Textarea
            aria-label="Духовные цели"
            value={d.spirit.goals}
            onChange={(e) => update((x) => void (x.spirit.goals = e.target.value))}
            placeholder="Чего хочу достичь в вере и характере"
          />
        </Card>
        <Card>
          <h2 className="font-semibold mb-2">Молитвы дня</h2>
          <div className="flex gap-3 flex-wrap mb-3">
            {PRAYERS.map((p, i) => (
              <label key={p} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  className="size-5"
                  checked={day.prayers[i] ?? false}
                  onChange={() =>
                    patch((s) => {
                      const a = [...s.prayers];
                      while (a.length < 5) a.push(false);
                      a[i] = !a[i];
                      s.prayers = a;
                    })
                  }
                />{" "}
                {p}
              </label>
            ))}
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Чтение Корана, страниц">
              <Input
                type="number"
                min={0}
                value={day.quranPages}
                onChange={(e) => patch((s) => void (s.quranPages = Math.max(0, Number(e.target.value))))}
              />
            </Field>
            <Field label={`Зикр, количество`}>
              <div className="flex gap-2">
                <Input
                  type="number"
                  min={0}
                  value={day.zikr}
                  onChange={(e) => patch((s) => void (s.zikr = Math.max(0, Number(e.target.value))))}
                />
                <Button onClick={() => patch((s) => void (s.zikr += 33))}>+33</Button>
              </div>
            </Field>
          </div>
        </Card>
        <Card>
          <h2 className="font-semibold mb-2">Размышления и характер</h2>
          <Field label="Благодарность">
            <Textarea
              value={day.gratitude}
              onChange={(e) => patch((s) => void (s.gratitude = e.target.value))}
            />
          </Field>
          <Field label="Добрые поступки">
            <Textarea
              value={day.goodDeeds}
              onChange={(e) => patch((s) => void (s.goodDeeds = e.target.value))}
            />
          </Field>
          <Field label="Работа над характером">
            <Textarea
              value={day.character}
              onChange={(e) => patch((s) => void (s.character = e.target.value))}
            />
          </Field>
          <Field label="Самоконтроль (1–10)">
            <Stars
              label="Самоконтроль"
              value={day.selfControl}
              onChange={(n) => patch((s) => void (s.selfControl = n))}
            />
          </Field>
          <Field label="Личные размышления">
            <Textarea
              value={day.reflection}
              onChange={(e) => patch((s) => void (s.reflection = e.target.value))}
            />
          </Field>
        </Card>
        <Card>
          <h2 className="font-semibold mb-1">99 имён Аллаха</h2>
          <p className="text-sm mb-2">
            Имя дня: <b>{nameOfDay[0]}</b> — {nameOfDay[1]}
          </p>
          <p className="text-sm mb-2" data-testid="names-count">
            Выучено: {learned.size} из 99
          </p>
          <Input
            aria-label="Поиск по именам"
            placeholder="Поиск…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <ul className="grid sm:grid-cols-2 gap-x-4 mt-2 max-h-80 overflow-y-auto">
            {list.map(({ n, i }) => (
              <li key={i}>
                <label className="flex gap-2 items-center py-1">
                  <input
                    type="checkbox"
                    className="size-5"
                    checked={learned.has(i)}
                    onChange={() =>
                      update((x) => {
                        x.spirit.learnedNames = learned.has(i)
                          ? x.spirit.learnedNames.filter((v) => v !== i)
                          : [...x.spirit.learnedNames, i];
                      })
                    }
                    aria-label={`Выучено: ${n[0]}`}
                  />
                  <span>
                    {i + 1}. {n[0]} — <span style={{ color: "var(--muted)" }}>{n[1]}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
