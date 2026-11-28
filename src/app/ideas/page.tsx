"use client";
import { useState } from "react";
import { useData, update } from "@/lib/store";
import { IdeaSchema, ProjectSchema, type Idea } from "@/lib/schema";
import { today, uid } from "@/lib/domain/dates";
import { addTask } from "@/lib/actions";
import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  Empty,
  Field,
  Input,
  PageTitle,
  Select,
  Textarea,
} from "@/components/ui";
import { GoalForm, blankGoal } from "@/components/goals";
import type { Goal } from "@/lib/schema";

const KINDS: Record<Idea["kind"], string> = {
  idea: "Идея",
  thought: "Мысль",
  observation: "Наблюдение",
  quote: "Цитата",
  business: "Бизнес-предложение",
  project: "Будущий проект",
  personal: "Личная запись",
};

export default function IdeasPage() {
  const d = useData();
  const [text, setText] = useState("");
  const [kind, setKind] = useState<Idea["kind"]>("idea");
  const [tags, setTags] = useState("");
  const [q, setQ] = useState("");
  const [tag, setTag] = useState("");
  const [err, setErr] = useState("");
  const [del, setDel] = useState<Idea | null>(null);
  const [goal, setGoal] = useState<{ g: Goal; id: string } | null>(null);
  const [msg, setMsg] = useState("");
  const add = () => {
    const r = IdeaSchema.safeParse({
      id: uid(),
      text,
      kind,
      tags: tags
        .split(/[,\s]+/)
        .map((t) => t.replace(/^#/, "").trim())
        .filter(Boolean),
      createdAt: new Date().toISOString(),
    });
    if (!r.success) return setErr(r.error.issues[0].message);
    update((x) => void x.ideas.unshift(r.data));
    setText("");
    setTags("");
    setErr("");
  };
  const all = Array.from(new Set(d.ideas.flatMap((i) => i.tags)));
  const list = d.ideas.filter(
    (i) =>
      (!tag || i.tags.includes(tag)) &&
      (!q || (i.text + i.tags.join(" ")).toLowerCase().includes(q.toLowerCase())),
  );
  const mark = (id: string, what: string) =>
    update((x) => {
      const i = x.ideas.find((y) => y.id === id);
      if (i) i.converted = what;
    });
  return (
    <>
      <PageTitle title="Мои идеи" subtitle="Быстрое сохранение мыслей, цитат и будущих проектов" />
      <Card className="mb-4">
        <Field label="Новая запись">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Что пришло в голову?"
          />
        </Field>
        <div className="grid sm:grid-cols-3 gap-2">
          <Select
            aria-label="Тип записи"
            value={kind}
            onChange={(e) => setKind(e.target.value as Idea["kind"])}
          >
            {Object.entries(KINDS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
          <Input
            aria-label="Теги"
            placeholder="теги через запятую"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
          />
          <Button variant="primary" onClick={add}>
            Сохранить
          </Button>
        </div>
        {err && (
          <p role="alert" className="text-sm mt-1" style={{ color: "var(--danger)" }}>
            {err}
          </p>
        )}
      </Card>
      <div className="flex gap-2 flex-wrap mb-3">
        <Input
          aria-label="Поиск"
          placeholder="🔍 Поиск"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ maxWidth: 260 }}
        />
        <Button size="sm" onClick={() => setTag("")} className={!tag ? "btn-primary" : ""}>
          Все
        </Button>
        {all.map((t) => (
          <Button
            key={t}
            size="sm"
            onClick={() => setTag(t === tag ? "" : t)}
            className={tag === t ? "btn-primary" : ""}
          >
            #{t}
          </Button>
        ))}
      </div>
      {msg && (
        <p role="status" className="mb-2 text-sm" style={{ color: "var(--ok)" }}>
          {msg}
        </p>
      )}
      {list.length === 0 ? (
        <Card>
          <Empty>Ничего не найдено</Empty>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-3">
          {list.map((i) => (
            <Card key={i.id} data-testid="idea-card">
              <div className="flex gap-2 items-center mb-1">
                <Badge>{KINDS[i.kind]}</Badge>
                {i.tags.map((t) => (
                  <span key={t} className="text-xs">
                    #{t}
                  </span>
                ))}
                {i.converted && <Badge color="var(--ok)">→ {i.converted}</Badge>}
              </div>
              <p className="whitespace-pre-wrap">{i.text}</p>
              <div className="flex gap-1 flex-wrap mt-2">
                <Button
                  size="sm"
                  onClick={() => {
                    addTask({ title: i.text.slice(0, 120), description: i.text, date: today() });
                    mark(i.id, "задача");
                    setMsg("Задача создана");
                  }}
                >
                  → Задача
                </Button>
                <Button
                  size="sm"
                  onClick={() =>
                    setGoal({
                      g: blankGoal("year", { title: i.text.slice(0, 120), description: i.text }),
                      id: i.id,
                    })
                  }
                >
                  → Цель
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    const p = ProjectSchema.parse({
                      id: uid(),
                      name: i.text.slice(0, 80),
                      description: i.text,
                      start: today(),
                    });
                    update((x) => void x.projects.push(p));
                    mark(i.id, "проект");
                    setMsg("Проект создан");
                  }}
                >
                  → Проект
                </Button>
                <Button size="sm" variant="danger" aria-label="Удалить запись" onClick={() => setDel(i)}>
                  Удалить
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
      {goal && (
        <GoalForm
          goal={goal.g}
          onClose={() => setGoal(null)}
          onSaved={() => {
            mark(goal.id, "цель");
            setMsg("Цель создана");
          }}
        />
      )}
      {del && (
        <ConfirmModal
          message="Удалить запись?"
          onNo={() => setDel(null)}
          onYes={() => {
            update((x) => void (x.ideas = x.ideas.filter((y) => y.id !== del.id)));
            setDel(null);
          }}
        />
      )}
    </>
  );
}
