"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useData, update } from "@/lib/store";
import { uid } from "@/lib/domain/dates";
import { Button, Card, Field, Input, PageTitle, Progress, Textarea } from "@/components/ui";
import { WheelEditor } from "@/components/Wheel";
import { GoalForm, blankGoal } from "@/components/goals";
import { AreasEditor } from "@/components/AreasEditor";
import type { Goal } from "@/lib/schema";
import { HORIZON_LABEL, goalProgress } from "@/lib/domain/goals";

const STEPS = ["Моя миссия", "Мои ценности", "Направления жизни", "Колесо баланса", "Цели"];

export default function Setup() {
  const d = useData();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [val, setVal] = useState("");
  const [goal, setGoal] = useState<Goal | null>(null);
  const m = d.mission;
  const setM = (k: keyof typeof m, v: string) => update((x) => void (x.mission[k] = v));
  const addVal = () => {
    const n = val.trim();
    if (n) {
      update((x) => void x.values.push({ id: uid(), name: n }));
      setVal("");
    }
  };
  const moveVal = (i: number, dir: -1 | 1) =>
    update((x) => {
      const j = i + dir;
      if (j < 0 || j >= x.values.length) return;
      [x.values[i], x.values[j]] = [x.values[j], x.values[i]];
    });
  const finish = () => {
    update((x) => void (x.settings.setupDone = true));
    router.push("/");
  };

  return (
    <>
      <PageTitle
        title="Первоначальная настройка"
        subtitle={`Шаг ${step + 1} из ${STEPS.length}: ${STEPS[step]}`}
        actions={<Button onClick={finish}>Пропустить</Button>}
      />
      <Progress value={((step + 1) / STEPS.length) * 100} label="Прогресс настройки" />
      <div className="mt-4">
        {step === 0 && (
          <Card>
            <Field label="Кто я?">
              <Textarea value={m.who} onChange={(e) => setM("who", e.target.value)} />
            </Field>
            <Field label="Каким человеком хочу стать?">
              <Textarea value={m.becoming} onChange={(e) => setM("becoming", e.target.value)} />
            </Field>
            <Field label="Ради чего я живу? (моя миссия)">
              <Textarea value={m.purpose} onChange={(e) => setM("purpose", e.target.value)} />
            </Field>
            <Field label="Что хочу оставить после себя?">
              <Textarea value={m.legacy} onChange={(e) => setM("legacy", e.target.value)} />
            </Field>
            <Field label="Какие принципы не готов нарушать?">
              <Textarea value={m.principles} onChange={(e) => setM("principles", e.target.value)} />
            </Field>
          </Card>
        )}
        {step === 1 && (
          <Card>
            <p className="text-sm mb-3" style={{ color: "var(--muted)" }}>
              Добавьте ценности и расположите по важности — самая важная сверху.
            </p>
            <ol className="mb-3">
              {d.values.map((v, i) => (
                <li key={v.id} className="flex items-center gap-2 mb-1" data-testid="value-item">
                  <span className="w-6">{i + 1}.</span>
                  <span className="flex-1">{v.name}</span>
                  <Button
                    size="sm"
                    aria-label={`Выше: ${v.name}`}
                    onClick={() => moveVal(i, -1)}
                    disabled={i === 0}
                  >
                    ↑
                  </Button>
                  <Button
                    size="sm"
                    aria-label={`Ниже: ${v.name}`}
                    onClick={() => moveVal(i, 1)}
                    disabled={i === d.values.length - 1}
                  >
                    ↓
                  </Button>
                  <Button
                    size="sm"
                    aria-label={`Удалить: ${v.name}`}
                    onClick={() => update((x) => void (x.values = x.values.filter((y) => y.id !== v.id)))}
                  >
                    ✕
                  </Button>
                </li>
              ))}
            </ol>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                addVal();
              }}
            >
              <Input
                aria-label="Новая ценность"
                placeholder="Например: честность"
                value={val}
                onChange={(e) => setVal(e.target.value)}
              />
              <Button variant="primary" type="submit">
                Добавить
              </Button>
            </form>
          </Card>
        )}
        {step === 2 && (
          <Card>
            <AreasEditor />
          </Card>
        )}
        {step === 3 && (
          <Card>
            <WheelEditor />
          </Card>
        )}
        {step === 4 && (
          <Card>
            <p className="text-sm mb-3" style={{ color: "var(--muted)" }}>
              Поставьте хотя бы одну глобальную цель и цель на год. Остальные можно добавить позже в разделе
              «Цели».
            </p>
            <ul className="mb-3">
              {d.goals.map((g) => (
                <li key={g.id} className="py-1">
                  🎯 {g.title}{" "}
                  <span className="text-xs" style={{ color: "var(--muted)" }}>
                    ({HORIZON_LABEL[g.horizon]}, {goalProgress(g, d.goals)}%)
                  </span>
                </li>
              ))}
            </ul>
            <div className="flex gap-2 flex-wrap">
              <Button variant="primary" onClick={() => setGoal(blankGoal("life"))}>
                + Глобальная цель
              </Button>
              <Button onClick={() => setGoal(blankGoal("year"))}>+ Цель на год</Button>
            </div>
            {goal && <GoalForm goal={goal} onClose={() => setGoal(null)} />}
          </Card>
        )}
      </div>
      <div className="flex justify-between mt-4">
        <Button disabled={step === 0} onClick={() => setStep(step - 1)}>
          ← Назад
        </Button>
        {step < STEPS.length - 1 ? (
          <Button variant="primary" onClick={() => setStep(step + 1)}>
            Далее →
          </Button>
        ) : (
          <Button variant="primary" onClick={finish}>
            Завершить настройку
          </Button>
        )}
      </div>
    </>
  );
}
