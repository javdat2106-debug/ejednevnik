const pad = (n: number) => String(n).padStart(2, "0");

export function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function parseDate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
export function today(): string {
  return toDateStr(new Date());
}
export function addDays(s: string, n: number): string {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}
/** Понедельник недели, в которую попадает дата. */
export function weekStart(s: string): string {
  const d = parseDate(s);
  const dow = (d.getDay() + 6) % 7; // 0 = Пн
  return addDays(s, -dow);
}
export function weekdayIndex(s: string): number {
  return (parseDate(s).getDay() + 6) % 7;
}
export function monthKey(s: string): string {
  return s.slice(0, 7);
}
export function quarterKey(s: string): string {
  const d = parseDate(s);
  return `${d.getFullYear()}-Q${Math.floor(d.getMonth() / 3) + 1}`;
}
export function yearKey(s: string): string {
  return s.slice(0, 4);
}
export function datesBetween(from: string, to: string): string[] {
  const out: string[] = [];
  for (let c = from; c <= to; c = addDays(c, 1)) out.push(c);
  return out;
}
export function isInPeriod(date: string, kind: "week" | "month" | "quarter" | "year", ref: string): boolean {
  if (!date) return false;
  switch (kind) {
    case "week":
      return weekStart(date) === weekStart(ref);
    case "month":
      return monthKey(date) === monthKey(ref);
    case "quarter":
      return quarterKey(date) === quarterKey(ref);
    default:
      return yearKey(date) === yearKey(ref);
  }
}
export function addMonths(s: string, n: number): string {
  const d = parseDate(s);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last));
  return toDateStr(d);
}
export function formatDateRu(
  s: string,
  opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" },
) {
  if (!s) return "";
  return parseDate(s).toLocaleDateString("ru-RU", opts);
}
export function minutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}
export function uid(): string {
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
}
