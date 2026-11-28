import type { Currency, Transaction } from "../schema";

export type Totals = Partial<Record<Currency, number>>;

export function sumByCurrency(items: { amount: number; currency: Currency }[]): Totals {
  const t: Totals = {};
  for (const i of items) t[i.currency] = round2((t[i.currency] ?? 0) + i.amount);
  return t;
}
export const round2 = (n: number) => Math.round(n * 100) / 100;

export function summarize(txs: Transaction[]) {
  const by = (type: Transaction["type"]) => sumByCurrency(txs.filter((t) => t.type === type));
  const income = by("income");
  const expense = by("expense");
  const saving = by("saving");
  const investment = by("investment");
  const currencies = new Set<Currency>(txs.map((t) => t.currency));
  const balance: Totals = {};
  for (const c of currencies) {
    balance[c] = round2((income[c] ?? 0) - (expense[c] ?? 0) - (saving[c] ?? 0) - (investment[c] ?? 0));
  }
  return { income, expense, saving, investment, balance };
}

/**
 * Конвертация только при явно заданном курсе. rates[c] = сколько базовой валюты в 1 единице c.
 * Возвращает null, если для какой-либо присутствующей валюты курс не задан.
 */
export function convertTotal(totals: Totals, base: Currency, rates: Record<string, number>): number | null {
  let sum = 0;
  for (const [cur, amount] of Object.entries(totals) as [Currency, number][]) {
    if (cur === base) sum += amount;
    else if (rates[cur] && rates[cur] > 0) sum += amount * rates[cur];
    else return null;
  }
  return round2(sum);
}

export function monthTx(txs: Transaction[], month: string) {
  return txs.filter((t) => t.date.startsWith(month));
}

export function expensesByCategory(txs: Transaction[], currency: Currency) {
  const m = new Map<string, number>();
  for (const t of txs)
    if (t.type === "expense" && t.currency === currency)
      m.set(t.category || "Без категории", round2((m.get(t.category || "Без категории") ?? 0) + t.amount));
  return [...m.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}

export function formatMoney(n: number, c: Currency): string {
  return `${new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 }).format(n)} ${c}`;
}

export function budgetUsage(
  txs: Transaction[],
  category: string,
  currency: Currency,
  month: string,
  limit: number,
) {
  const spent = txs
    .filter(
      (t) =>
        t.type === "expense" &&
        t.currency === currency &&
        t.category === category &&
        t.date.startsWith(month),
    )
    .reduce((s, t) => s + t.amount, 0);
  return { spent: round2(spent), percent: Math.round((spent / limit) * 100) };
}
