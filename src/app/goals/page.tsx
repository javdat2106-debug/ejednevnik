"use client";
import { useState } from "react";
import { useData } from "@/lib/store";
import { goalTree, goalProgress, HORIZON_LABEL, tasksForGoal, type GoalNode } from "@/lib/domain/goals";
import type { Goal } from "@/lib/schema";
import { deleteGoal } from "@/lib/actions";
import { Badge, Button, Card, ConfirmModal, Empty, PageTitle, Progress } from "@/components/ui";
import { GoalForm, blankGoal } from "@/components/goals";
import { formatDateRu } from "@/lib/domain/dates";

function Node({
  n,
  depth,
  onEdit,
  onAdd,
  onDel,
}: {
  n: GoalNode;
  depth: number;
  onEdit: (g: Goal) => void;
  onAdd: (p: Goal) => void;
  onDel: (g: Goal) => void;
}) {
  const d = useData();
  const g = n.goal;
  const p = goalProgress(g, d.goals);
  const area = d.areas.find((a) => a.id === g.areaId);
  const tasks = tasksForGoal(g.id, d.tasks, d.goals);
  return (
    <div style={{ marginLeft: depth ? 16 : 0 }} className="mb-2" data-testid="goal-node">
      <Card>
        <div className="flex flex-wrap justify-between gap-2">
          <div>
            <div className="flex gap-2 items-center flex-wrap">
              <Badge>{HORIZON_LABEL[g.horizon]}</Badge>
              {area && (
                <span className="text-xs">
                  {area.emoji} {area.name}
                </span>
              )}
              {g.status === "done" && <Badge color="var(--ok)">достигнута</Badge>}
            </div>
            <h3 className="text-lg font-semibold mt-1">{g.title}</h3>
            {g.deadline && (
              <p className="text-xs" style={{ color: "var(--muted)" }}>
                Срок: {formatDateRu(g.deadline)}
              </p>
            )}
            {g.measurable && <p className="text-sm">📏 {g.measurable}</p>}
            {g.nextAction && <p className="text-sm">➡️ Следующее действие: {g.nextAction}</p>}
            <p className="text-xs" style={{ color: "var(--muted)" }}>
              Задач: {tasks.length}, выполнено: {tasks.filter((t) => t.status === "done").length}
            </p>
          </div>
          <div className="flex gap-1 flex-wrap items-start">
            <Button size="sm" onClick={() => onAdd(g)}>
              + Подцель
            </Button>
            <Button size="sm" onClick={() => onEdit(g)}>
              Изменить
            </Button>
            <Button
              size="sm"
              variant="danger"
              aria-label={`Удалить цель ${g.title}`}
              onClick={() => onDel(g)}
            >
              Удалить
            </Button>
          </div>
        </div>
        <div className="mt-2 flex items-center gap-2">
          <div className="flex-1">
            <Progress value={p} label={`Прогресс цели ${g.title}`} />
          </div>
          <span className="text-sm w-10 text-right">{p}%</span>
        </div>
      </Card>
      {n.children.map((c) => (
        <Node key={c.goal.id} n={c} depth={depth + 1} onEdit={onEdit} onAdd={onAdd} onDel={onDel} />
      ))}
    </div>
  );
}

export default function GoalsPage() {
  const d = useData();
  const [edit, setEdit] = useState<Goal | null>(null);
  const [del, setDel] = useState<Goal | null>(null);
  const tree = goalTree(d.goals);
  const nextHorizon: Record<string, Goal["horizon"]> = {
    life: "10y",
    "10y": "5y",
    "5y": "3y",
    "3y": "year",
    year: "quarter",
    quarter: "month",
    month: "week",
    week: "week",
  };
  return (
    <>
      <PageTitle
        title="Цели"
        subtitle="Миссия → глобальные цели → год → месяц → неделя → задача"
        actions={
          <Button variant="primary" onClick={() => setEdit(blankGoal("life"))}>
            + Новая цель
          </Button>
        }
      />
      {d.mission.purpose && (
        <Card className="mb-4">
          <p className="text-xs" style={{ color: "var(--muted)" }}>
            Моя миссия
          </p>
          <p className="serif text-lg">{d.mission.purpose}</p>
        </Card>
      )}
      {tree.length === 0 ? (
        <Card>
          <Empty>Целей пока нет. Создайте первую — например, глобальную цель жизни.</Empty>
        </Card>
      ) : (
        tree.map((n) => (
          <Node
            key={n.goal.id}
            n={n}
            depth={0}
            onEdit={setEdit}
            onAdd={(p) => setEdit(blankGoal(nextHorizon[p.horizon], { parentId: p.id, areaId: p.areaId }))}
            onDel={setDel}
          />
        ))
      )}
      {edit && <GoalForm goal={edit} onClose={() => setEdit(null)} />}
      {del && (
        <ConfirmModal
          message={`Удалить цель «${del.title}»? Подцели будут подчинены вышестоящей цели, задачи останутся без привязки.`}
          onNo={() => setDel(null)}
          onYes={() => {
            deleteGoal(del.id);
            setDel(null);
          }}
        />
      )}
    </>
  );
}
