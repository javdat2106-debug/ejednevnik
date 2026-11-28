"use client";
import { useState } from "react";
import { useData, update } from "@/lib/store";
import { CURRENCIES, ProjectSchema, type Project, type ProjectTask } from "@/lib/schema";
import { today, uid, datesBetween, addDays, parseDate } from "@/lib/domain/dates";
import { projectProgress, projectsAnalytics, timelineBar } from "@/lib/domain/projects";
import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  Empty,
  Field,
  Input,
  Modal,
  PageTitle,
  Progress,
  Select,
  Tabs,
  Textarea,
} from "@/components/ui";
import { formatMoney } from "@/lib/domain/finance";

type View = "list" | "kanban" | "calendar" | "timeline" | "analytics";
const STATUS = { planning: "Планирование", active: "В работе", paused: "Пауза", done: "Завершён" } as const;
const TS: Record<ProjectTask["status"], string> = { todo: "К выполнению", doing: "В работе", done: "Готово" };
const blank = (): Project => ProjectSchema.parse({ id: uid(), name: "x", start: today() });

function ProjectForm({ project, onClose }: { project: Project; onClose: () => void }) {
  const d = useData();
  const [p, setP] = useState(project);
  const [err, setErr] = useState("");
  const [tt, setTt] = useState("");
  const [st, setSt] = useState("");
  const [rk, setRk] = useState("");
  const [lk, setLk] = useState({ title: "", url: "" });
  const set = <K extends keyof Project>(k: K, v: Project[K]) => setP((x) => ({ ...x, [k]: v }));
  const save = () => {
    const r = ProjectSchema.safeParse(p);
    if (!r.success) return setErr(r.error.issues[0].message);
    if (r.data.start && r.data.end && r.data.end < r.data.start)
      return setErr("Дата окончания раньше даты начала");
    update((x) => {
      const i = x.projects.findIndex((y) => y.id === p.id);
      if (i >= 0) x.projects[i] = r.data;
      else x.projects.push(r.data);
    });
    onClose();
  };
  const safeUrl = (u: string) => /^https?:\/\//i.test(u);
  return (
    <Modal title={project.name ? "Проект" : "Новый проект"} onClose={onClose} wide>
      <Field label="Название">
        <Input value={p.name} onChange={(e) => set("name", e.target.value)} />
      </Field>
      {err && (
        <p role="alert" className="text-sm mb-2" style={{ color: "var(--danger)" }}>
          {err}
        </p>
      )}
      <Field label="Описание">
        <Textarea value={p.description} onChange={(e) => set("description", e.target.value)} />
      </Field>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Цель проекта">
          <Input value={p.goal} onChange={(e) => set("goal", e.target.value)} />
        </Field>
        <Field label="Связанная жизненная цель">
          <Select value={p.goalId} onChange={(e) => set("goalId", e.target.value)}>
            <option value="">—</option>
            {d.goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Бюджет">
          <Input
            type="number"
            min={0}
            value={p.budget}
            onChange={(e) => set("budget", Math.max(0, Number(e.target.value)))}
          />
        </Field>
        <Field label="Валюта">
          <Select value={p.currency} onChange={(e) => set("currency", e.target.value as Project["currency"])}>
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </Field>
        <Field label="Начало">
          <Input type="date" value={p.start} onChange={(e) => set("start", e.target.value)} />
        </Field>
        <Field label="Окончание">
          <Input type="date" value={p.end} onChange={(e) => set("end", e.target.value)} />
        </Field>
        <Field label="Статус">
          <Select value={p.status} onChange={(e) => set("status", e.target.value as Project["status"])}>
            {Object.entries(STATUS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Ответственные лица">
          <Input value={p.people} onChange={(e) => set("people", e.target.value)} />
        </Field>
      </div>
      <Field label="Следующее действие">
        <Input value={p.nextAction} onChange={(e) => set("nextAction", e.target.value)} />
      </Field>

      <fieldset className="mb-3">
        <legend className="text-sm font-medium">Этапы реализации</legend>
        {p.stages.map((s) => (
          <div key={s.id} className="flex gap-2 items-center mb-1">
            <input
              type="checkbox"
              className="size-5"
              checked={s.done}
              aria-label={`Этап: ${s.title}`}
              onChange={() =>
                set(
                  "stages",
                  p.stages.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)),
                )
              }
            />
            <span className="flex-1">{s.title}</span>
            <Button
              size="sm"
              aria-label={`Удалить этап ${s.title}`}
              onClick={() =>
                set(
                  "stages",
                  p.stages.filter((x) => x.id !== s.id),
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
            value={st}
            onChange={(e) => setSt(e.target.value)}
            placeholder="Новый этап"
          />
          <Button
            onClick={() => {
              if (st.trim()) {
                set("stages", [...p.stages, { id: uid(), title: st.trim(), done: false }]);
                setSt("");
              }
            }}
          >
            +
          </Button>
        </div>
      </fieldset>

      <fieldset className="mb-3">
        <legend className="text-sm font-medium">Задачи</legend>
        {p.tasks.map((t) => (
          <div key={t.id} className="grid grid-cols-12 gap-1 items-center mb-1">
            <span className="col-span-12 sm:col-span-4">{t.title}</span>
            <Select
              className="col-span-5 sm:col-span-3"
              aria-label={`Статус задачи ${t.title}`}
              value={t.status}
              onChange={(e) =>
                set(
                  "tasks",
                  p.tasks.map((x) =>
                    x.id === t.id ? { ...x, status: e.target.value as ProjectTask["status"] } : x,
                  ),
                )
              }
            >
              {Object.entries(TS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
            <Input
              className="col-span-4 sm:col-span-2"
              aria-label={`Ответственный за ${t.title}`}
              placeholder="Кто"
              value={t.assignee}
              onChange={(e) =>
                set(
                  "tasks",
                  p.tasks.map((x) => (x.id === t.id ? { ...x, assignee: e.target.value } : x)),
                )
              }
            />
            <Input
              className="col-span-3 sm:col-span-2"
              type="date"
              aria-label={`Срок ${t.title}`}
              value={t.due}
              onChange={(e) =>
                set(
                  "tasks",
                  p.tasks.map((x) => (x.id === t.id ? { ...x, due: e.target.value } : x)),
                )
              }
            />
            <Button
              size="sm"
              className="col-span-1"
              aria-label={`Удалить задачу ${t.title}`}
              onClick={() =>
                set(
                  "tasks",
                  p.tasks.filter((x) => x.id !== t.id),
                )
              }
            >
              ✕
            </Button>
          </div>
        ))}
        <div className="flex gap-2">
          <Input
            aria-label="Новая задача проекта"
            value={tt}
            onChange={(e) => setTt(e.target.value)}
            placeholder="Новая задача проекта"
            onKeyDown={(e) => {
              if (e.key === "Enter" && tt.trim()) {
                e.preventDefault();
                set("tasks", [
                  ...p.tasks,
                  { id: uid(), title: tt.trim(), status: "todo", assignee: "", due: "", subtasks: [] },
                ]);
                setTt("");
              }
            }}
          />
          <Button
            onClick={() => {
              if (tt.trim()) {
                set("tasks", [
                  ...p.tasks,
                  { id: uid(), title: tt.trim(), status: "todo", assignee: "", due: "", subtasks: [] },
                ]);
                setTt("");
              }
            }}
          >
            + Задача
          </Button>
        </div>
      </fieldset>

      <fieldset className="mb-3">
        <legend className="text-sm font-medium">Риски</legend>
        {p.risks.map((r) => (
          <div key={r.id} className="flex gap-2 items-center mb-1">
            <Badge
              color={r.level === "high" ? "var(--danger)" : r.level === "mid" ? "var(--qc)" : "var(--ok)"}
            >
              {r.level === "high" ? "высокий" : r.level === "mid" ? "средний" : "низкий"}
            </Badge>
            <span className="flex-1">{r.text}</span>
            <Button
              size="sm"
              aria-label={`Удалить риск ${r.text}`}
              onClick={() =>
                set(
                  "risks",
                  p.risks.filter((x) => x.id !== r.id),
                )
              }
            >
              ✕
            </Button>
          </div>
        ))}
        <div className="flex gap-2">
          <Input
            aria-label="Новый риск"
            value={rk}
            onChange={(e) => setRk(e.target.value)}
            placeholder="Описание риска"
          />
          <Button
            onClick={() => {
              if (rk.trim()) {
                set("risks", [...p.risks, { id: uid(), text: rk.trim(), level: "mid" }]);
                setRk("");
              }
            }}
          >
            + Риск
          </Button>
        </div>
      </fieldset>

      <fieldset className="mb-3">
        <legend className="text-sm font-medium">Документы и ссылки</legend>
        {p.links.map((l) => (
          <div key={l.id} className="flex gap-2 items-center mb-1">
            {safeUrl(l.url) ? (
              <a className="underline flex-1" href={l.url} target="_blank" rel="noopener noreferrer">
                {l.title || l.url}
              </a>
            ) : (
              <span className="flex-1">{l.title}</span>
            )}
            <Button
              size="sm"
              aria-label={`Удалить ссылку ${l.title}`}
              onClick={() =>
                set(
                  "links",
                  p.links.filter((x) => x.id !== l.id),
                )
              }
            >
              ✕
            </Button>
          </div>
        ))}
        <div className="flex gap-2 flex-wrap">
          <Input
            aria-label="Название ссылки"
            className="flex-1"
            value={lk.title}
            onChange={(e) => setLk({ ...lk, title: e.target.value })}
            placeholder="Название"
          />
          <Input
            aria-label="URL ссылки"
            className="flex-1"
            value={lk.url}
            onChange={(e) => setLk({ ...lk, url: e.target.value })}
            placeholder="https://…"
          />
          <Button
            onClick={() => {
              if (!safeUrl(lk.url)) return setErr("Ссылка должна начинаться с http:// или https://");
              set("links", [...p.links, { id: uid(), title: lk.title || lk.url, url: lk.url }]);
              setLk({ title: "", url: "" });
              setErr("");
            }}
          >
            + Ссылка
          </Button>
        </div>
      </fieldset>
      <div className="flex justify-end gap-2">
        <Button onClick={onClose}>Отмена</Button>
        <Button variant="primary" onClick={save}>
          Сохранить проект
        </Button>
      </div>
    </Modal>
  );
}

export default function ProjectsPage() {
  const d = useData();
  const [view, setView] = useState<View>("list");
  const [edit, setEdit] = useState<Project | null>(null);
  const [del, setDel] = useState<Project | null>(null);
  const ps = d.projects;
  const an = projectsAnalytics(ps);
  const setTaskStatus = (pid: string, tid: string, status: ProjectTask["status"]) =>
    update((x) => {
      const t = x.projects.find((p) => p.id === pid)?.tasks.find((t) => t.id === tid);
      if (t) t.status = status;
    });
  const allTasks = ps.flatMap((p) => p.tasks.map((t) => ({ p, t })));
  const dates = ps
    .flatMap((p) => [p.start, p.end])
    .filter(Boolean)
    .sort();
  const minD = dates[0] ?? today();
  const maxD = dates[dates.length - 1] ?? addDays(today(), 30);
  const month = today().slice(0, 7);
  const monthDates = datesBetween(
    `${month}-01`,
    `${month}-${String(new Date(Number(month.slice(0, 4)), Number(month.slice(5)), 0).getDate()).padStart(2, "0")}`,
  );
  return (
    <>
      <PageTitle
        title="Проекты"
        subtitle="Бизнес-проекты: этапы, задачи, риски, бюджет"
        actions={
          <Button variant="primary" onClick={() => setEdit({ ...blank(), name: "" })}>
            + Проект
          </Button>
        }
      />
      <Tabs<View>
        value={view}
        onChange={setView}
        items={[
          ["list", "Список"],
          ["kanban", "Канбан"],
          ["calendar", "Календарь"],
          ["timeline", "Таймлайн"],
          ["analytics", "Аналитика"],
        ]}
      />
      {ps.length === 0 && (
        <Card>
          <Empty>Проектов пока нет. Создайте первый.</Empty>
        </Card>
      )}
      {view === "list" && (
        <div className="grid md:grid-cols-2 gap-3">
          {ps.map((p) => (
            <Card key={p.id} data-testid="project-card">
              <div className="flex justify-between gap-2">
                <h3 className="font-semibold text-lg">{p.name}</h3>
                <Badge>{STATUS[p.status]}</Badge>
              </div>
              {p.goal && <p className="text-sm">🎯 {p.goal}</p>}
              <div className="my-2">
                <Progress value={projectProgress(p)} label={`Прогресс ${p.name}`} />
                <span className="text-xs">{projectProgress(p)}%</span>
              </div>
              {p.budget > 0 && <p className="text-sm">Бюджет: {formatMoney(p.budget, p.currency)}</p>}
              {p.nextAction && <p className="text-sm">➡️ {p.nextAction}</p>}
              <p className="text-xs" style={{ color: "var(--muted)" }}>
                Задач: {p.tasks.length} · Рисков: {p.risks.length}
              </p>
              <div className="flex gap-1 mt-2">
                <Button size="sm" onClick={() => setEdit(p)}>
                  Открыть
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  aria-label={`Удалить проект ${p.name}`}
                  onClick={() => setDel(p)}
                >
                  Удалить
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
      {view === "kanban" && (
        <div className="grid md:grid-cols-3 gap-3" data-testid="kanban">
          {(Object.keys(TS) as ProjectTask["status"][]).map((s) => (
            <Card
              key={s}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                const [pid, tid] = e.dataTransfer.getData("text/plain").split("|");
                if (pid && tid) setTaskStatus(pid, tid, s);
              }}
            >
              <h3 className="font-semibold mb-2">
                {TS[s]} ({allTasks.filter((x) => x.t.status === s).length})
              </h3>
              {allTasks
                .filter((x) => x.t.status === s)
                .map(({ p, t }) => (
                  <div
                    key={t.id}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData("text/plain", `${p.id}|${t.id}`)}
                    className="rounded-lg p-2 mb-2 border"
                    style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}
                  >
                    <div>{t.title}</div>
                    <div className="text-xs" style={{ color: "var(--muted)" }}>
                      {p.name}
                      {t.assignee && ` · ${t.assignee}`}
                    </div>
                    <div className="flex gap-1 mt-1">
                      {(Object.keys(TS) as ProjectTask["status"][])
                        .filter((x) => x !== s)
                        .map((x) => (
                          <Button
                            key={x}
                            size="sm"
                            aria-label={`${t.title}: ${TS[x]}`}
                            onClick={() => setTaskStatus(p.id, t.id, x)}
                          >
                            → {TS[x]}
                          </Button>
                        ))}
                    </div>
                  </div>
                ))}
            </Card>
          ))}
        </div>
      )}
      {view === "calendar" && (
        <Card>
          <h3 className="font-semibold mb-2">Сроки в {month}</h3>
          <div className="grid grid-cols-7 gap-1 text-xs">
            {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((n) => (
              <div key={n} className="text-center" style={{ color: "var(--muted)" }}>
                {n}
              </div>
            ))}
            {Array.from({ length: (parseDate(monthDates[0]).getDay() + 6) % 7 }).map((_, i) => (
              <div key={i} />
            ))}
            {monthDates.map((dt) => {
              const items = [
                ...allTasks.filter((x) => x.t.due === dt).map((x) => x.t.title),
                ...ps.filter((p) => p.end === dt).map((p) => `🏁 ${p.name}`),
              ];
              return (
                <div
                  key={dt}
                  className="border rounded p-1 min-h-14"
                  style={{ borderColor: "var(--border)" }}
                >
                  <div style={{ color: "var(--muted)" }}>{Number(dt.slice(8))}</div>
                  {items.map((i, k) => (
                    <div key={k} className="truncate" title={i}>
                      {i}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </Card>
      )}
      {view === "timeline" && (
        <Card>
          <p className="text-xs mb-2" style={{ color: "var(--muted)" }}>
            {minD} — {maxD}
          </p>
          {ps.map((p) => {
            const b = timelineBar(p, minD, maxD);
            return (
              <div key={p.id} className="mb-3">
                <div className="text-sm">
                  {p.name}{" "}
                  <span className="text-xs" style={{ color: "var(--muted)" }}>
                    {p.start} → {p.end || "…"}
                  </span>
                </div>
                <div className="relative h-5 rounded" style={{ background: "var(--surface-2)" }}>
                  <div
                    className="absolute h-5 rounded"
                    style={{
                      left: `${b.left}%`,
                      width: `${b.width}%`,
                      background: "var(--accent)",
                      opacity: 0.85,
                    }}
                    role="img"
                    aria-label={`Полоса проекта ${p.name}`}
                  />
                </div>
              </div>
            );
          })}
        </Card>
      )}
      {view === "analytics" && (
        <div className="grid sm:grid-cols-2 gap-3" data-testid="proj-analytics">
          <Card>
            <h3 className="font-semibold">Сводка</h3>
            <p>
              Всего проектов: <b>{an.total}</b>
            </p>
            <p>
              Средний прогресс: <b>{an.avg}%</b>
            </p>
            <p>
              Высоких рисков: <b>{an.highRisks}</b>
            </p>
          </Card>
          <Card>
            <h3 className="font-semibold">По статусам</h3>
            {Object.entries(an.byStatus).map(([k, v]) => (
              <p key={k}>
                {STATUS[k as Project["status"]]}: {v}
              </p>
            ))}
          </Card>
          <Card>
            <h3 className="font-semibold">Бюджеты (по валютам)</h3>
            {Object.keys(an.budget).length === 0 ? (
              <Empty>Нет данных</Empty>
            ) : (
              Object.entries(an.budget).map(([c, v]) => (
                <p key={c}>{formatMoney(v, c as Project["currency"])}</p>
              ))
            )}
          </Card>
        </div>
      )}
      {edit && <ProjectForm project={edit} onClose={() => setEdit(null)} />}
      {del && (
        <ConfirmModal
          message={`Удалить проект «${del.name}» со всеми задачами?`}
          onNo={() => setDel(null)}
          onYes={() => {
            update((x) => void (x.projects = x.projects.filter((p) => p.id !== del.id)));
            setDel(null);
          }}
        />
      )}
    </>
  );
}
