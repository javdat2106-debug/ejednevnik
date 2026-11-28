"use client";
import { useState } from "react";
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import { useData, update } from "@/lib/store";
import { today, uid } from "@/lib/domain/dates";
import { Button, Card, Empty } from "./ui";

export function WheelEditor() {
  const d = useData();
  const last = d.wheel[d.wheel.length - 1];
  const [scores, setScores] = useState<Record<string, number>>(() =>
    Object.fromEntries(d.areas.map((a) => [a.id, last?.scores[a.id] ?? 5])),
  );
  const [saved, setSaved] = useState(false);
  const chart = d.areas.map((a) => ({ area: a.name.split(" ")[0], full: a.name, value: scores[a.id] ?? 5 }));
  const save = () => {
    update((x) => {
      const cleaned = Object.fromEntries(x.areas.map((a) => [a.id, scores[a.id] ?? 5]));
      const ex = x.wheel.find((w) => w.date === today());
      if (ex) ex.scores = cleaned;
      else x.wheel.push({ id: uid(), date: today(), scores: cleaned });
    });
    setSaved(true);
  };
  return (
    <div>
      <div className="grid md:grid-cols-2 gap-4 items-center">
        <div style={{ height: 320 }} aria-label="Колесо жизненного баланса" role="img">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={chart} outerRadius="70%">
              <PolarGrid />
              <PolarAngleAxis dataKey="area" tick={{ fontSize: 11, fill: "var(--text)" }} />
              <PolarRadiusAxis domain={[0, 10]} tickCount={6} tick={{ fontSize: 10 }} />
              <Radar
                dataKey="value"
                stroke="var(--accent)"
                fill="var(--accent)"
                fillOpacity={0.35}
                isAnimationActive={false}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
        <div>
          {d.areas.map((a) => (
            <label key={a.id} className="flex items-center gap-2 text-sm mb-2">
              <span className="w-28 sm:w-40 shrink-0">
                {a.emoji} {a.name}
              </span>
              <input
                type="range"
                min={1}
                max={10}
                value={scores[a.id] ?? 5}
                onChange={(e) => {
                  setSaved(false);
                  setScores((s) => ({ ...s, [a.id]: Number(e.target.value) }));
                }}
                className="flex-1"
                aria-label={`Оценка: ${a.name}`}
              />
              <span className="w-6 text-right" data-testid={`score-${a.id}`}>
                {scores[a.id] ?? 5}
              </span>
            </label>
          ))}
          <Button variant="primary" onClick={save}>
            Сохранить оценку
          </Button>
          {saved && (
            <span role="status" className="ml-2 text-sm" style={{ color: "var(--ok)" }}>
              Сохранено ✓
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function WheelHistory() {
  const d = useData();
  if (d.wheel.length < 1)
    return (
      <Card>
        <Empty>История появится после первой оценки.</Empty>
      </Card>
    );
  const rows = d.wheel.map((w) => {
    const vals = d.areas.map((a) => w.scores[a.id]).filter((v): v is number => typeof v === "number");
    return {
      date: w.date,
      avg: vals.length ? Math.round((vals.reduce((s, v) => s + v, 0) / vals.length) * 10) / 10 : 0,
      ...Object.fromEntries(d.areas.map((a) => [a.name, w.scores[a.id]])),
    };
  });
  return (
    <Card>
      <h3 className="font-semibold mb-2">Динамика оценок</h3>
      <div style={{ height: 260 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} />
            <YAxis domain={[0, 10]} />
            <Tooltip />
            <Legend />
            <Line
              dataKey="avg"
              name="Среднее"
              stroke="var(--accent)"
              strokeWidth={3}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="text-xs" style={{ color: "var(--muted)" }}>
        Замеров: {rows.length}
      </p>
    </Card>
  );
}
