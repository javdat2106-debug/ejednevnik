"use client";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useData, update } from "@/lib/store";
import { CURRENCIES, TransactionSchema, type Currency } from "@/lib/schema";
import { today, uid } from "@/lib/domain/dates";
import {
  budgetUsage,
  convertTotal,
  expensesByCategory,
  formatMoney,
  monthTx,
  summarize,
  type Totals,
} from "@/lib/domain/finance";
import { Button, Card, ConfirmModal, Empty, Input, PageTitle, Progress, Select, Tabs } from "@/components/ui";

type Tab = "ops" | "budget" | "debts" | "planned" | "goals" | "analytics";
const TYPES = { income: "Доход", expense: "Расход", saving: "Накопление", investment: "Инвестиция" } as const;

function TotalsLine({ label, t, color }: { label: string; t: Totals; color?: string }) {
  const e = Object.entries(t) as [Currency, number][];
  return (
    <p className="text-sm">
      <span style={{ color: "var(--muted)" }}>{label}: </span>
      {e.length
        ? e.map(([c, v], i) => (
            <b key={c} style={{ color }}>
              {i ? " · " : ""}
              {formatMoney(v, c)}
            </b>
          ))
        : "—"}
    </p>
  );
}

export default function FinancePage() {
  const d = useData();
  const f = d.finance;
  const [tab, setTab] = useState<Tab>("ops");
  const [month, setMonth] = useState(today().slice(0, 7));
  const [tx, setTx] = useState({
    date: today(),
    type: "expense",
    amount: "",
    currency: d.settings.baseCurrency as string,
    category: "",
    note: "",
  });
  const [err, setErr] = useState("");
  const [del, setDel] = useState<string | null>(null);
  const [debt, setDebt] = useState({ who: "", direction: "owe", amount: "", currency: "UZS", due: "" });
  const [pl, setPl] = useState({ title: "", amount: "", currency: "UZS", date: "" });
  const [fg, setFg] = useState({ title: "", target: "", currency: "UZS" });
  const [bg, setBg] = useState({ category: "", limit: "", currency: "UZS" });
  const txs = monthTx(f.transactions, month).sort((a, b) => b.date.localeCompare(a.date));
  const sum = summarize(txs);
  const conv = convertTotal(sum.balance, d.settings.baseCurrency, d.settings.rates);

  const addTx = () => {
    const r = TransactionSchema.safeParse({ id: uid(), ...tx, amount: Number(tx.amount) });
    if (!r.success) return setErr(r.error.issues[0].message);
    update((x) => void x.finance.transactions.push(r.data));
    setErr("");
    setTx({ ...tx, amount: "", note: "" });
  };
  const cur = (v: string, set: (c: string) => void, label = "Валюта") => (
    <Select aria-label={label} value={v} onChange={(e) => set(e.target.value)}>
      {CURRENCIES.map((c) => (
        <option key={c}>{c}</option>
      ))}
    </Select>
  );
  const chartData =
    (["income", "expense"] as const).length &&
    CURRENCIES.map((c) => ({ currency: c, Доходы: sum.income[c] ?? 0, Расходы: sum.expense[c] ?? 0 })).filter(
      (r) => r.Доходы || r.Расходы,
    );

  return (
    <>
      <PageTitle
        title="Финансы"
        subtitle="Суммы разных валют не смешиваются без явного курса (задаётся в «Настройках»)"
        actions={
          <Input
            type="month"
            aria-label="Месяц"
            value={month}
            onChange={(e) => e.target.value && setMonth(e.target.value)}
          />
        }
      />
      <Card className="mb-4" data-testid="fin-summary">
        <TotalsLine label="Доходы" t={sum.income} color="var(--ok)" />
        <TotalsLine label="Расходы" t={sum.expense} color="var(--danger)" />
        <TotalsLine label="Накопления" t={sum.saving} />
        <TotalsLine label="Инвестиции" t={sum.investment} />
        <TotalsLine label="Остаток" t={sum.balance} />
        <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
          {Object.keys(sum.balance).length > 1
            ? conv === null
              ? "Итог в базовой валюте не показан: задайте курсы всех валют в «Настройках»."
              : `Итог в ${d.settings.baseCurrency} по заданным курсам: ${formatMoney(conv, d.settings.baseCurrency)}`
            : ""}
        </p>
      </Card>
      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        items={[
          ["ops", "Операции"],
          ["budget", "Бюджет"],
          ["debts", "Долги"],
          ["planned", "Платежи"],
          ["goals", "Цели"],
          ["analytics", "Аналитика"],
        ]}
      />

      {tab === "ops" && (
        <>
          <Card className="mb-3">
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
              <Input
                type="date"
                aria-label="Дата операции"
                value={tx.date}
                onChange={(e) => setTx({ ...tx, date: e.target.value })}
              />
              <Select
                aria-label="Тип операции"
                value={tx.type}
                onChange={(e) => setTx({ ...tx, type: e.target.value })}
              >
                {Object.entries(TYPES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
              <Input
                type="number"
                min={0}
                step="any"
                aria-label="Сумма"
                placeholder="Сумма"
                value={tx.amount}
                onChange={(e) => setTx({ ...tx, amount: e.target.value })}
              />
              {cur(tx.currency, (c) => setTx({ ...tx, currency: c }))}
              <Input
                aria-label="Категория"
                placeholder="Категория"
                value={tx.category}
                onChange={(e) => setTx({ ...tx, category: e.target.value })}
              />
              <Button variant="primary" onClick={addTx}>
                Сохранить
              </Button>
            </div>
            <Input
              className="mt-2"
              aria-label="Заметка"
              placeholder="Заметка"
              value={tx.note}
              onChange={(e) => setTx({ ...tx, note: e.target.value })}
            />
            {err && (
              <p role="alert" className="text-sm mt-1" style={{ color: "var(--danger)" }}>
                {err}
              </p>
            )}
          </Card>
          <Card>
            {txs.length === 0 ? (
              <Empty>Операций за месяц нет</Empty>
            ) : (
              <ul data-testid="tx-list">
                {txs.map((t) => (
                  <li
                    key={t.id}
                    className="flex gap-2 items-center py-1 border-b"
                    style={{ borderColor: "var(--border)" }}
                  >
                    <span className="w-24 text-sm">{t.date}</span>
                    <span className="flex-1">
                      {TYPES[t.type]} · {t.category || "—"}{" "}
                      {t.note && <span style={{ color: "var(--muted)" }}>({t.note})</span>}
                    </span>
                    <b style={{ color: t.type === "income" ? "var(--ok)" : "var(--text)" }}>
                      {t.type === "income" ? "+" : "−"}
                      {formatMoney(t.amount, t.currency)}
                    </b>
                    <Button
                      size="sm"
                      aria-label={`Удалить операцию ${t.category || t.date}`}
                      onClick={() => setDel(t.id)}
                    >
                      ✕
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}

      {tab === "budget" && (
        <Card>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
            <Input
              aria-label="Категория бюджета"
              placeholder="Категория"
              value={bg.category}
              onChange={(e) => setBg({ ...bg, category: e.target.value })}
            />
            <Input
              type="number"
              aria-label="Лимит"
              placeholder="Лимит"
              value={bg.limit}
              onChange={(e) => setBg({ ...bg, limit: e.target.value })}
            />
            {cur(bg.currency, (c) => setBg({ ...bg, currency: c }))}
            <Button
              variant="primary"
              onClick={() => {
                if (bg.category && Number(bg.limit) > 0) {
                  update(
                    (x) =>
                      void x.finance.budgets.push({
                        id: uid(),
                        category: bg.category,
                        limit: Number(bg.limit),
                        currency: bg.currency as Currency,
                      }),
                  );
                  setBg({ ...bg, category: "", limit: "" });
                }
              }}
            >
              Добавить
            </Button>
          </div>
          {f.budgets.length === 0 ? (
            <Empty>Лимитов нет</Empty>
          ) : (
            f.budgets.map((b) => {
              const u = budgetUsage(f.transactions, b.category, b.currency, month, b.limit);
              return (
                <div key={b.id} className="mb-3">
                  <div className="flex justify-between text-sm">
                    <span>{b.category}</span>
                    <span>
                      {formatMoney(u.spent, b.currency)} / {formatMoney(b.limit, b.currency)} ({u.percent}%)
                    </span>
                  </div>
                  <Progress
                    value={u.percent}
                    color={u.percent > 100 ? "var(--danger)" : "var(--accent)"}
                    label={`Бюджет ${b.category}`}
                  />
                  <Button
                    size="sm"
                    className="mt-1"
                    aria-label={`Удалить бюджет ${b.category}`}
                    onClick={() =>
                      update((x) => void (x.finance.budgets = x.finance.budgets.filter((y) => y.id !== b.id)))
                    }
                  >
                    Удалить
                  </Button>
                </div>
              );
            })
          )}
        </Card>
      )}

      {tab === "debts" && (
        <Card>
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 mb-3">
            <Input
              aria-label="Кто"
              placeholder="Кто"
              value={debt.who}
              onChange={(e) => setDebt({ ...debt, who: e.target.value })}
            />
            <Select
              aria-label="Направление долга"
              value={debt.direction}
              onChange={(e) => setDebt({ ...debt, direction: e.target.value })}
            >
              <option value="owe">Я должен</option>
              <option value="owed">Мне должны</option>
            </Select>
            <Input
              type="number"
              aria-label="Сумма долга"
              placeholder="Сумма"
              value={debt.amount}
              onChange={(e) => setDebt({ ...debt, amount: e.target.value })}
            />
            {cur(debt.currency, (c) => setDebt({ ...debt, currency: c }))}
            <Input
              type="date"
              aria-label="Срок долга"
              value={debt.due}
              onChange={(e) => setDebt({ ...debt, due: e.target.value })}
            />
            <Button
              variant="primary"
              onClick={() => {
                if (debt.who && Number(debt.amount) > 0) {
                  update(
                    (x) =>
                      void x.finance.debts.push({
                        id: uid(),
                        who: debt.who,
                        direction: debt.direction as "owe" | "owed",
                        amount: Number(debt.amount),
                        currency: debt.currency as Currency,
                        due: debt.due,
                        paid: false,
                      }),
                  );
                  setDebt({ ...debt, who: "", amount: "" });
                }
              }}
            >
              Добавить
            </Button>
          </div>
          {f.debts.length === 0 ? (
            <Empty>Долгов нет</Empty>
          ) : (
            f.debts.map((x) => (
              <div key={x.id} className="flex gap-2 items-center py-1">
                <input
                  type="checkbox"
                  className="size-5"
                  checked={x.paid}
                  aria-label={`Погашен: ${x.who}`}
                  onChange={() =>
                    update((s) => {
                      const t = s.finance.debts.find((y) => y.id === x.id);
                      if (t) t.paid = !t.paid;
                    })
                  }
                />
                <span className="flex-1" style={x.paid ? { textDecoration: "line-through" } : undefined}>
                  {x.direction === "owe" ? "Я должен" : "Мне должен"} {x.who}:{" "}
                  {formatMoney(x.amount, x.currency)} {x.due && `до ${x.due}`}
                </span>
                <Button
                  size="sm"
                  aria-label={`Удалить долг ${x.who}`}
                  onClick={() =>
                    update((s) => void (s.finance.debts = s.finance.debts.filter((y) => y.id !== x.id)))
                  }
                >
                  ✕
                </Button>
              </div>
            ))
          )}
        </Card>
      )}

      {tab === "planned" && (
        <Card>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-3">
            <Input
              aria-label="Название платежа"
              placeholder="Платёж"
              value={pl.title}
              onChange={(e) => setPl({ ...pl, title: e.target.value })}
            />
            <Input
              type="number"
              aria-label="Сумма платежа"
              placeholder="Сумма"
              value={pl.amount}
              onChange={(e) => setPl({ ...pl, amount: e.target.value })}
            />
            {cur(pl.currency, (c) => setPl({ ...pl, currency: c }))}
            <Input
              type="date"
              aria-label="Дата платежа"
              value={pl.date}
              onChange={(e) => setPl({ ...pl, date: e.target.value })}
            />
            <Button
              variant="primary"
              onClick={() => {
                if (pl.title && Number(pl.amount) > 0) {
                  update(
                    (x) =>
                      void x.finance.planned.push({
                        id: uid(),
                        title: pl.title,
                        amount: Number(pl.amount),
                        currency: pl.currency as Currency,
                        date: pl.date,
                        paid: false,
                      }),
                  );
                  setPl({ ...pl, title: "", amount: "" });
                }
              }}
            >
              Добавить
            </Button>
          </div>
          {f.planned.length === 0 ? (
            <Empty>Планируемых платежей нет</Empty>
          ) : (
            [...f.planned]
              .sort((a, b) => a.date.localeCompare(b.date))
              .map((x) => (
                <div key={x.id} className="flex gap-2 items-center py-1">
                  <input
                    type="checkbox"
                    className="size-5"
                    checked={x.paid}
                    aria-label={`Оплачено: ${x.title}`}
                    onChange={() =>
                      update((s) => {
                        const t = s.finance.planned.find((y) => y.id === x.id);
                        if (t) t.paid = !t.paid;
                      })
                    }
                  />
                  <span className="flex-1">
                    {x.date} · {x.title}: {formatMoney(x.amount, x.currency)}
                  </span>
                  <Button
                    size="sm"
                    aria-label={`Удалить платёж ${x.title}`}
                    onClick={() =>
                      update((s) => void (s.finance.planned = s.finance.planned.filter((y) => y.id !== x.id)))
                    }
                  >
                    ✕
                  </Button>
                </div>
              ))
          )}
        </Card>
      )}

      {tab === "goals" && (
        <Card>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
            <Input
              aria-label="Финансовая цель"
              placeholder="Цель (например, подушка)"
              value={fg.title}
              onChange={(e) => setFg({ ...fg, title: e.target.value })}
            />
            <Input
              type="number"
              aria-label="Целевая сумма"
              placeholder="Сумма"
              value={fg.target}
              onChange={(e) => setFg({ ...fg, target: e.target.value })}
            />
            {cur(fg.currency, (c) => setFg({ ...fg, currency: c }))}
            <Button
              variant="primary"
              onClick={() => {
                if (fg.title && Number(fg.target) > 0) {
                  update(
                    (x) =>
                      void x.finance.goals.push({
                        id: uid(),
                        title: fg.title,
                        target: Number(fg.target),
                        current: 0,
                        currency: fg.currency as Currency,
                      }),
                  );
                  setFg({ ...fg, title: "", target: "" });
                }
              }}
            >
              Добавить
            </Button>
          </div>
          {f.goals.length === 0 ? (
            <Empty>Финансовых целей нет</Empty>
          ) : (
            f.goals.map((g) => {
              const p = Math.min(100, Math.round((g.current / g.target) * 100));
              return (
                <div key={g.id} className="mb-3">
                  <div className="flex justify-between text-sm">
                    <span>{g.title}</span>
                    <span>
                      {formatMoney(g.current, g.currency)} / {formatMoney(g.target, g.currency)}
                    </span>
                  </div>
                  <Progress value={p} label={g.title} />
                  <div className="flex gap-2 mt-1">
                    <Input
                      type="number"
                      className="max-w-40"
                      aria-label={`Накоплено: ${g.title}`}
                      value={g.current}
                      onChange={(e) =>
                        update((s) => {
                          const t = s.finance.goals.find((y) => y.id === g.id);
                          if (t) t.current = Math.max(0, Number(e.target.value));
                        })
                      }
                    />
                    <Button
                      size="sm"
                      aria-label={`Удалить цель ${g.title}`}
                      onClick={() =>
                        update((s) => void (s.finance.goals = s.finance.goals.filter((y) => y.id !== g.id)))
                      }
                    >
                      Удалить
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </Card>
      )}

      {tab === "analytics" && (
        <div className="grid gap-3">
          <Card>
            <h3 className="font-semibold mb-2">Доходы и расходы за месяц (по валютам)</h3>
            {chartData.length === 0 ? (
              <Empty>Нет данных</Empty>
            ) : (
              <div style={{ height: 240 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="currency" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="Доходы" fill="#1f7a46" isAnimationActive={false} />
                    <Bar dataKey="Расходы" fill="#b3261e" isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
          {CURRENCIES.map((c) => {
            const cats = expensesByCategory(txs, c);
            return cats.length ? (
              <Card key={c}>
                <h3 className="font-semibold mb-1">Расходы по категориям, {c}</h3>
                {cats.map((x) => (
                  <p key={x.name} className="text-sm">
                    {x.name}: {formatMoney(x.value, c)}
                  </p>
                ))}
              </Card>
            ) : null;
          })}
        </div>
      )}
      {del && (
        <ConfirmModal
          message="Удалить эту операцию?"
          onNo={() => setDel(null)}
          onYes={() => {
            update((x) => void (x.finance.transactions = x.finance.transactions.filter((t) => t.id !== del)));
            setDel(null);
          }}
        />
      )}
    </>
  );
}
