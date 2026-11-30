export const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
export const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
export const WEEKDAYS = ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье'];
export const WD_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
export const HOURS = Array.from({ length: 24 }, (_, i) => i);

export const pad = (n) => String(n).padStart(2, '0');
export const today = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};
/** 0 = понедельник … 6 = воскресенье */
export const weekday = (d) => (d.getDay() + 6) % 7;
export const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const startOfWeek = (d) => addDays(d, -weekday(d));
export const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Обратное преобразование: 'YYYY', 'YYYY-MM' или 'YYYY-MM-DD' → Date */
export function keyToDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m ? m - 1 : 0, d || 1);
}

/** Ключ периода: день и неделя — дата (у недели — её понедельник), месяц 'YYYY-MM', год 'YYYY' */
export function periodKey(type, d) {
  switch (type) {
    case 'day': return dayKey(d);
    case 'week': return dayKey(startOfWeek(d));
    case 'month': return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
    default: return String(d.getFullYear());
  }
}

export function shiftDate(type, d, n) {
  const y = d.getFullYear(), m = d.getMonth(), day = d.getDate();
  if (type === 'day') return new Date(y, m, day + n);
  if (type === 'week') return new Date(y, m, day + 7 * n);
  const ty = type === 'month' ? y : y + n;
  const tm = type === 'month' ? m + n : m;
  const first = new Date(ty, tm, 1);
  return new Date(first.getFullYear(), first.getMonth(), Math.min(day, daysInMonth(first.getFullYear(), first.getMonth())));
}

export function isoWeek(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const wd = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - wd);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - yearStart) / 864e5 + 1) / 7);
}

export function weekRange(d) {
  const a = startOfWeek(d), b = addDays(a, 6);
  if (a.getFullYear() !== b.getFullYear())
    return `${a.getDate()} ${MONTHS_GEN[a.getMonth()]} ${a.getFullYear()} – ${b.getDate()} ${MONTHS_GEN[b.getMonth()]} ${b.getFullYear()}`;
  if (a.getMonth() !== b.getMonth())
    return `${a.getDate()} ${MONTHS_GEN[a.getMonth()]} – ${b.getDate()} ${MONTHS_GEN[b.getMonth()]}`;
  return `${a.getDate()}–${b.getDate()} ${MONTHS_GEN[a.getMonth()]}`;
}

export function periodTitle(type, d) {
  switch (type) {
    case 'day': return `${d.getDate()} ${MONTHS_GEN[d.getMonth()]}`;
    case 'week': return `Неделя ${isoWeek(startOfWeek(d))}`;
    case 'month': return MONTHS[d.getMonth()];
    default: return `${d.getFullYear()} год`;
  }
}

export function periodSubtitle(type, d) {
  switch (type) {
    case 'day': return `${WEEKDAYS[weekday(d)]}, ${d.getFullYear()}`;
    case 'week': return weekRange(d);
    case 'month': return String(d.getFullYear());
    default: return '';
  }
}

/** Короткая подпись периода записи — для поиска */
export function entryLabel(e) {
  const d = keyToDate(e.pkey);
  switch (e.ptype) {
    case 'day': return `${d.getDate()} ${MONTHS_GEN[d.getMonth()]} ${d.getFullYear()}` + (e.hour != null ? ` · ${pad(e.hour)}:00` : ' · план дня');
    case 'week': return `Неделя ${isoWeek(d)} · ${weekRange(d)}`;
    case 'month': return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    default: return `${d.getFullYear()} год`;
  }
}

export const NEXT_LABEL = {
  day: 'на завтра',
  week: 'на следующую неделю',
  month: 'на следующий месяц',
  year: 'на следующий год',
};
