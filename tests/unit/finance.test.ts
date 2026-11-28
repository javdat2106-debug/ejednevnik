import { describe, expect, it } from "vitest";
import { TransactionSchema, type Transaction } from "@/lib/schema";
import {
  budgetUsage,
  convertTotal,
  expensesByCategory,
  formatMoney,
  monthTx,
  summarize,
  sumByCurrency,
} from "@/lib/domain/finance";

const tx = (p: Partial<Transaction>): Transaction =>
  TransactionSchema.parse({
    id: Math.random().toString(),
    date: "2026-11-10",
    type: "expense",
    amount: 10,
    currency: "UZS",
    ...p,
  });

describe("finance", () => {
  it("does not mix currencies", () => {
    const s = sumByCurrency([
      { amount: 100, currency: "USD" },
      { amount: 5, currency: "EUR" },
      { amount: 50, currency: "USD" },
    ]);
    expect(s).toEqual({ USD: 150, EUR: 5 });
  });
  it("avoids floating point drift", () =>
    expect(
      sumByCurrency([
        { amount: 0.1, currency: "USD" },
        { amount: 0.2, currency: "USD" },
      ]).USD,
    ).toBe(0.3));
  it("summarize balance per currency", () => {
    const s = summarize([
      tx({ type: "income", amount: 1000, currency: "USD" }),
      tx({ type: "expense", amount: 200, currency: "USD" }),
      tx({ type: "saving", amount: 100, currency: "USD" }),
      tx({ type: "income", amount: 5000, currency: "UZS" }),
      tx({ type: "investment", amount: 1000, currency: "UZS" }),
    ]);
    expect(s.balance).toEqual({ USD: 700, UZS: 4000 });
  });
  it("convertTotal requires explicit rates", () => {
    expect(convertTotal({ UZS: 1000, USD: 1 }, "UZS", {})).toBeNull();
    expect(convertTotal({ UZS: 1000, USD: 1 }, "UZS", { USD: 12000 })).toBe(13000);
    expect(convertTotal({ UZS: 1000 }, "UZS", {})).toBe(1000);
    expect(convertTotal({ USD: 1 }, "UZS", { USD: 0 })).toBeNull();
  });
  it("rejects non-positive amount", () =>
    expect(
      TransactionSchema.safeParse({ id: "1", date: "2026-11-10", type: "income", amount: 0, currency: "USD" })
        .success,
    ).toBe(false));
  it("rejects unknown currency", () =>
    expect(
      TransactionSchema.safeParse({ id: "1", date: "2026-11-10", type: "income", amount: 1, currency: "XYZ" })
        .success,
    ).toBe(false));
  it("monthTx + expensesByCategory", () => {
    const l = [
      tx({ category: "Еда", amount: 5 }),
      tx({ category: "Еда", amount: 7 }),
      tx({ category: "Дом", amount: 20 }),
      tx({ date: "2026-10-01" }),
      tx({ category: "Еда", currency: "USD" }),
    ];
    const m = monthTx(l, "2026-11");
    expect(m.length).toBe(4);
    expect(expensesByCategory(m, "UZS")).toEqual([
      { name: "Дом", value: 20 },
      { name: "Еда", value: 12 },
    ]);
  });
  it("budgetUsage", () => {
    const l = [tx({ category: "Еда", amount: 50 }), tx({ category: "Еда", amount: 100, currency: "USD" })];
    expect(budgetUsage(l, "Еда", "UZS", "2026-11", 100)).toEqual({ spent: 50, percent: 50 });
  });
  it("formatMoney includes currency", () => expect(formatMoney(1234.5, "USD")).toContain("USD"));
});
