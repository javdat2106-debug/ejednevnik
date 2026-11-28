"use client";
import { useState } from "react";
import { useData } from "@/lib/store";
import { GoalSchema, HORIZONS, type Goal, type Horizon } from "@/lib/schema";
import { HORIZON_LABEL, canSetParent } from "@/lib/domain/goals";
import { uid } from "@/lib/domain/dates";
import { saveGoal } from "@/lib/actions";
import { Button, Field, Input, Modal, Select, Textarea } from "./ui";

export function blankGoal(horizon: Horizon = "year", extra: Partial<Goal> = {}): Goal {
  const base = GoalSchema.parse({ id: uid(), title: "x", horizon, createdAt: new Date().toISOString() });
  return { ...base, title: "", ...extra };
}

export function GoalForm({
  goal,
  onClose,
  onSaved,
}: {
  goal: Goal;
  onClose: () => void;
  onSaved?: (g: Goal) => void;
}) {
  const d = useData();
  const [g, setG] = useState<Goal>(goal);
  const [err, setErr] = useState("");
  const [ms, setMs] = useState("");
  const set = <K extends keyof Goal>(k: K, v: Goal[K]) => setG((x) => ({ ...x, [k]: v }));
  const save = () => {
    const r = GoalSchema.safeParse(g);
    if (!r.success) return setErr(r.error.issues[0].message);
    if (!canSetParent(g.id, g.parentId, d.goals))
      return setErr("Нельзя выбрать эту цель родительской (цикл или более низкий уровень).");
    saveGoal(r.data);
    onSaved?.(r.data);
    onClose();
  };
  const parents = d.goals.filter((x) => x.id !== g.id && canSetParent(g.id, x.id, d.goals));
  return (
    <Modal title={goal.title ? "Редактирование цели" : "Новая цель"} onClose={onClose} wide>
      <Field label="Название (конкретно, SMART)">
        <Input value={g.title} onChange={(e) => set("title", e.target.value)} />
      </Field>
      {err && (
        <p role="alert" className="text-sm mb-2" style={{ color: "var(--danger)" }}>
          {err}
        </p>
      )}
      <div className="grid sm:grid-cols-3 gap-3">
        <Field label="Уровень">
          <Select value={g.horizon} onChange={(e) => set("horizon", e.target.value as Horizon)}>
            {HORIZONS.map((h) => (
              <option key={h} value={h}>
                {HORIZON_LABEL[h]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Категория">
          <Select value={g.areaId} onChange={(e) => set("areaId", e.target.value)}>
            <option value="">— не выбрана —</option>
            {d.areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.emoji} {a.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Срок">
          <Input type="date" value={g.deadline} onChange={(e) => set("deadline", e.target.value)} />
        </Field>
      </div>
      <Field label="Вышестоящая цель (чему служит)">
        <Select value={g.parentId} onChange={(e) => set("parentId", e.target.value)}>
          <option value="">— нет —</option>
          {parents.map((p) => (
            <option key={p.id} value={p.id}>
              {HORIZON_LABEL[p.horizon]}: {p.title}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Описание">
        <Textarea value={g.description} onChange={(e) => set("description", e.target.value)} />
      </Field>
      <Field label="Зачем мне это (причина)">
        <Textarea value={g.reason} onChange={(e) => set("reason", e.target.value)} />
      </Field>
      <Field label="Измеримый результат">
        <Input
          value={g.measurable}
          onChange={(e) => set("measurable", e.target.value)}
          placeholder="Например: 10 кг, 1 000 000 UZS, 12 книг"
        />
      </Field>
      <fieldset className="mb-3">
        <legend className="text-sm font-medium mb-1">Промежуточные этапы</legend>
        {g.milestones.map((m) => (
          <div key={m.id} className="flex gap-2 items-center mb-1">
            <input
              type="checkbox"
              className="size-5"
              checked={m.done}
              aria-label={`Этап выполнен: ${m.title}`}
              onChange={() =>
                set(
                  "milestones",
                  g.milestones.map((x) => (x.id === m.id ? { ...x, done: !x.done } : x)),
                )
              }
            />
            <span className="flex-1">{m.title}</span>
            <Button
              size="sm"
              aria-label={`Удалить этап ${m.title}`}
              onClick={() =>
                set(
                  "milestones",
                  g.milestones.filter((x) => x.id !== m.id),
                )
              }
            >
              ✕
            </Button>
          </div>
        ))}
        <div className="flex gap-2">
          <Input
            aria-label="Новый этап"
            value={ms}
            placeholder="Новый этап"
            onChange={(e) => setMs(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && ms.trim()) {
                e.preventDefault();
                set("milestones", [...g.milestones, { id: uid(), title: ms.trim(), done: false }]);
                setMs("");
              }
            }}
          />
          <Button
            onClick={() => {
              if (ms.trim()) {
                set("milestones", [...g.milestones, { id: uid(), title: ms.trim(), done: false }]);
                setMs("");
              }
            }}
          >
            +
          </Button>
        </div>
      </fieldset>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Необходимые ресурсы">
          <Textarea value={g.resources} onChange={(e) => set("resources", e.target.value)} />
        </Field>
        <Field label="Возможные препятствия">
          <Textarea value={g.obstacles} onChange={(e) => set("obstacles", e.target.value)} />
        </Field>
      </div>
      <Field label="Следующее конкретное действие">
        <Input value={g.nextAction} onChange={(e) => set("nextAction", e.target.value)} />
      </Field>
      {g.milestones.length === 0 && (
        <Field label={`Процент выполнения: ${g.progress}%`}>
          <input
            type="range"
            min={0}
            max={100}
            value={g.progress}
            onChange={(e) => set("progress", Number(e.target.value))}
            className="w-full"
            aria-label="Процент выполнения"
          />
        </Field>
      )}
      <div className="flex gap-2 justify-end">
        <Button onClick={onClose}>Отмена</Button>
        <Button variant="primary" onClick={save}>
          Сохранить цель
        </Button>
      </div>
    </Modal>
  );
}
