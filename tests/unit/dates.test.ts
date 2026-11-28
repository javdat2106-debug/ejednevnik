import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonths,
  datesBetween,
  isInPeriod,
  minutes,
  monthKey,
  parseDate,
  quarterKey,
  toDateStr,
  uid,
  weekStart,
  weekdayIndex,
  yearKey,
  formatDateRu,
} from "@/lib/domain/dates";

describe("dates", () => {
  it("toDateStr/parseDate round-trip", () => expect(toDateStr(parseDate("2026-02-28"))).toBe("2026-02-28"));
  it("addDays crosses month and year", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
  it("weekStart returns Monday", () => {
    expect(weekStart("2026-11-28")).toBe("2026-11-23"); // суббота
    expect(weekStart("2026-11-23")).toBe("2026-11-23");
    expect(weekStart("2026-11-29")).toBe("2026-11-23"); // воскресенье
  });
  it("weekdayIndex: Пн=0, Вс=6", () => {
    expect(weekdayIndex("2026-11-23")).toBe(0);
    expect(weekdayIndex("2026-11-29")).toBe(6);
  });
  it("keys", () => {
    expect(monthKey("2026-11-28")).toBe("2026-11");
    expect(quarterKey("2026-11-28")).toBe("2026-Q4");
    expect(quarterKey("2026-01-01")).toBe("2026-Q1");
    expect(yearKey("2026-11-28")).toBe("2026");
  });
  it("datesBetween inclusive", () =>
    expect(datesBetween("2026-01-30", "2026-02-02")).toEqual([
      "2026-01-30",
      "2026-01-31",
      "2026-02-01",
      "2026-02-02",
    ]));
  it("isInPeriod", () => {
    expect(isInPeriod("2026-11-24", "week", "2026-11-28")).toBe(true);
    expect(isInPeriod("2026-11-22", "week", "2026-11-28")).toBe(false);
    expect(isInPeriod("2026-11-01", "month", "2026-11-28")).toBe(true);
    expect(isInPeriod("2026-10-01", "quarter", "2026-12-31")).toBe(true);
    expect(isInPeriod("2025-10-01", "year", "2026-12-31")).toBe(false);
    expect(isInPeriod("", "year", "2026-12-31")).toBe(false);
  });
  it("addMonths clamps day", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2026-11-15", 3)).toBe("2027-02-15");
  });
  it("minutes", () => expect(minutes("09:30")).toBe(570));
  it("uid unique", () => expect(new Set(Array.from({ length: 200 }, uid)).size).toBe(200));
  it("formatDateRu", () => {
    expect(formatDateRu("")).toBe("");
    expect(formatDateRu("2026-11-28")).toContain("2026");
  });
});
