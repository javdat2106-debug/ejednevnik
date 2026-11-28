"use client";
import { useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useData, update } from "@/lib/store";
import { HealthEntrySchema, type HealthEntry } from "@/lib/schema";
import { today, uid } from "@/lib/domain/dates";
import { Button, Card, ConfirmModal, Empty, Field, Input, PageTitle, Textarea } from "@/components/ui";

const num = (v: string) => (v === "" ? undefined : Number(v));

export default function HealthPage() {
  const d = useData();
  const [f, setF] = useState<Record<string, string>>({ date: today() });
  const [err, setErr] = useState("");
  const [del, setDel] = useState<HealthEntry | null>(null);
  const set = (k: string, v: string) => setF((x) => ({ ...x, [k]: v }));
  if (!d.settings.healthEnabled)
    return (
      <>
        <PageTitle title="Здоровье" />
        <Card>
          <Empty>Раздел отключён в «Настройках».</Empty>
        </Card>
      </>
    );
  const save = () => {
    const r = HealthEntrySchema.safeParse({
      id: uid(),
      date: f.date,
      weight: num(f.weight ?? ""),
      systolic: num(f.systolic ?? ""),
      diastolic: num(f.diastolic ?? ""),
      sugar: num(f.sugar ?? ""),
      sleep: num(f.sleep ?? ""),
      steps: num(f.steps ?? ""),
      distance: num(f.distance ?? ""),
      activity: f.activity ?? "",
      food: f.food ?? "",
      feeling: f.feeling ?? "",
      meds: f.meds ?? "",
    });
    if (!r.success)
      return setErr(
        "Проверьте значения: " + r.error.issues[0].path.join(".") + " — " + r.error.issues[0].message,
      );
    const hasValue = Object.entries(r.data).some(
      ([k, v]) => !["id", "date"].includes(k) && v !== undefined && v !== "",
    );
    if (!hasValue) return setErr("Заполните хотя бы один показатель");
    update((x) => void x.health.push(r.data));
    setErr("");
    setF({ date: f.date });
  };
  const rows = [...d.health].sort((a, b) => a.date.localeCompare(b.date));
  const chart = (title: string, keys: [keyof HealthEntry, string, string][]) => {
    const has = rows.filter((r) => keys.some(([k]) => r[k] !== undefined));
    return (
      <Card>
        <h3 className="font-semibold mb-2">{title}</h3>
        {has.length === 0 ? (
          <Empty>Нет данных</Empty>
        ) : (
          <div style={{ height: 200 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={has}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis domain={["auto", "auto"]} />
                <Tooltip />
                <Legend />
                {keys.map(([k, name, color]) => (
                  <Line
                    key={k}
                    dataKey={k}
                    name={name}
                    stroke={color}
                    connectNulls
                    isAnimationActive={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>
    );
  };
  return (
    <>
      <PageTitle
        title="Дневник здоровья"
        subtitle="Записи добровольные и хранятся только на вашем устройстве"
      />
      <Card className="mb-4" style={{ borderColor: "var(--qc)" }}>
        <p className="text-sm">
          ⚠️ Приложение не ставит диагнозы и не заменяет врача. Не меняйте назначения врача на основании этих
          записей.
        </p>
      </Card>
      <Card className="mb-4">
        <h2 className="font-semibold mb-2">Новая запись</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Field label="Дата">
            <Input type="date" value={f.date ?? ""} onChange={(e) => set("date", e.target.value)} />
          </Field>
          <Field label="Вес, кг">
            <Input
              type="number"
              step="0.1"
              value={f.weight ?? ""}
              onChange={(e) => set("weight", e.target.value)}
            />
          </Field>
          <Field label="Давление, верхнее">
            <Input type="number" value={f.systolic ?? ""} onChange={(e) => set("systolic", e.target.value)} />
          </Field>
          <Field label="Давление, нижнее">
            <Input
              type="number"
              value={f.diastolic ?? ""}
              onChange={(e) => set("diastolic", e.target.value)}
            />
          </Field>
          <Field label="Сахар, ммоль/л">
            <Input
              type="number"
              step="0.1"
              value={f.sugar ?? ""}
              onChange={(e) => set("sugar", e.target.value)}
            />
          </Field>
          <Field label="Сон, часов">
            <Input
              type="number"
              step="0.1"
              value={f.sleep ?? ""}
              onChange={(e) => set("sleep", e.target.value)}
            />
          </Field>
          <Field label="Шагов">
            <Input type="number" value={f.steps ?? ""} onChange={(e) => set("steps", e.target.value)} />
          </Field>
          <Field label="Расстояние, км">
            <Input
              type="number"
              step="0.1"
              value={f.distance ?? ""}
              onChange={(e) => set("distance", e.target.value)}
            />
          </Field>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Физическая активность">
            <Input value={f.activity ?? ""} onChange={(e) => set("activity", e.target.value)} />
          </Field>
          <Field label="Питание">
            <Input value={f.food ?? ""} onChange={(e) => set("food", e.target.value)} />
          </Field>
          <Field label="Самочувствие">
            <Textarea rows={2} value={f.feeling ?? ""} onChange={(e) => set("feeling", e.target.value)} />
          </Field>
          <Field label="Приём лекарств (по назначению врача)">
            <Textarea rows={2} value={f.meds ?? ""} onChange={(e) => set("meds", e.target.value)} />
          </Field>
        </div>
        {err && (
          <p role="alert" className="text-sm mb-2" style={{ color: "var(--danger)" }}>
            {err}
          </p>
        )}
        <Button variant="primary" onClick={save}>
          Сохранить запись
        </Button>
      </Card>
      <div className="grid md:grid-cols-2 gap-3 mb-4">
        {chart("Вес", [["weight", "кг", "#3b6ea5"]])}
        {chart("Давление", [
          ["systolic", "верхнее", "#b3261e"],
          ["diastolic", "нижнее", "#3b6ea5"],
        ])}
        {chart("Сахар", [["sugar", "ммоль/л", "#c59a2b"]])}
        {chart("Сон и шаги", [
          ["sleep", "сон, ч", "#7c6f9b"],
          ["steps", "шаги", "#1f7a46"],
        ])}
      </div>
      <Card>
        <h2 className="font-semibold mb-2">История</h2>
        {rows.length === 0 ? (
          <Empty>Записей пока нет</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm" data-testid="health-table">
              <thead>
                <tr className="text-left">
                  <th>Дата</th>
                  <th>Вес</th>
                  <th>АД</th>
                  <th>Сахар</th>
                  <th>Сон</th>
                  <th>Шаги</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {[...rows].reverse().map((r) => (
                  <tr key={r.id} className="border-t" style={{ borderColor: "var(--border)" }}>
                    <td>{r.date}</td>
                    <td>{r.weight ?? "—"}</td>
                    <td>{r.systolic ? `${r.systolic}/${r.diastolic ?? "?"}` : "—"}</td>
                    <td>{r.sugar ?? "—"}</td>
                    <td>{r.sleep ?? "—"}</td>
                    <td>{r.steps ?? "—"}</td>
                    <td>
                      <Button size="sm" aria-label={`Удалить запись ${r.date}`} onClick={() => setDel(r)}>
                        ✕
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {del && (
        <ConfirmModal
          message={`Удалить запись от ${del.date}?`}
          onNo={() => setDel(null)}
          onYes={() => {
            update((x) => void (x.health = x.health.filter((h) => h.id !== del.id)));
            setDel(null);
          }}
        />
      )}
    </>
  );
}
