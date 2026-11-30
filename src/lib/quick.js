import { MONTHS_GEN, addDays, dayKey, isoWeek, pad, periodKey, shiftDate, startOfWeek, weekday, MONTHS, WEEKDAYS } from './dates';

/*
 * Разбор строки быстрого добавления, например:
 *   «завтра 14:00 встреча с командой !»
 *   «в пятницу в 9 позвонить в банк #работа»
 *   «25.12 купить подарки»
 *   «на следующей неделе сдать отчёт»
 * Без даты запись попадает в день, открытый сейчас.
 */

const TAGS = [
  ['#важно', 'red'], ['#срочно', 'orange'], ['#позже', 'green'], ['#работа', 'blue'], ['#личное', 'violet'],
];

const WD_WORDS = [
  ['понедельник', 'пн'], ['вторник', 'вт'], ['среда', 'среду', 'ср'], ['четверг', 'чт'],
  ['пятница', 'пятницу', 'пт'], ['суббота', 'субботу', 'сб'], ['воскресенье', 'вс'],
];

// Кириллица не входит в \b, поэтому границы слов задаём пробелами
const B = '(?:^|\\s)';
const E = '(?=\\s|$|[,.;])';
const re = (body) => new RegExp(`${B}${body}${E}`, 'i');

export function parseQuick(raw, base) {
  let s = ` ${raw} `;
  let date = null, hour = null, color = null, ptype = 'day';
  const take = (m) => { s = s.replace(m[0], ' '); };
  let m;

  for (const [tag, c] of TAGS) {
    const r = new RegExp(`${B}${tag}${E}`, 'i');
    if ((m = s.match(r))) { color = c; take(m); }
  }
  if ((m = s.match(/(?:^|\s)!(?=\s|$)/))) { color = color || 'red'; take(m); }

  // Периоды: неделя / месяц / год
  if ((m = s.match(re('на\\s+следующей\\s+неделе')))) { ptype = 'week'; date = shiftDate('week', base, 1); take(m); }
  else if ((m = s.match(re('(?:на\\s+(?:этой\\s+)?неделе)')))) { ptype = 'week'; date = base; take(m); }
  else if ((m = s.match(re('в\\s+следующем\\s+месяце')))) { ptype = 'month'; date = shiftDate('month', base, 1); take(m); }
  else if ((m = s.match(re('в\\s+(?:этом\\s+)?месяце')))) { ptype = 'month'; date = base; take(m); }
  else if ((m = s.match(re('в\\s+следующем\\s+году')))) { ptype = 'year'; date = shiftDate('year', base, 1); take(m); }
  else if ((m = s.match(re('в\\s+(?:этом\\s+)?году')))) { ptype = 'year'; date = base; take(m); }

  if (ptype === 'day') {
    const today = base;
    if ((m = s.match(re('сегодня')))) { date = today; take(m); }
    else if ((m = s.match(re('послезавтра')))) { date = addDays(today, 2); take(m); }
    else if ((m = s.match(re('завтра')))) { date = addDays(today, 1); take(m); }
    else if ((m = s.match(re('вчера')))) { date = addDays(today, -1); take(m); }
    else if ((m = s.match(re('через\\s+(\\d{1,3})\\s+(?:день|дня|дней)')))) { date = addDays(today, +m[1]); take(m); }
    else if ((m = s.match(re('через\\s+неделю')))) { date = addDays(today, 7); take(m); }
    else if ((m = s.match(re('(\\d{1,2})\\.(\\d{1,2})(?:\\.(\\d{2,4}))?'))) && +m[2] >= 1 && +m[2] <= 12) {
      let y = m[3] ? +m[3] : today.getFullYear();
      if (y < 100) y += 2000;
      const d = new Date(y, +m[2] - 1, +m[1]);
      if (d.getDate() === +m[1]) { date = d; take(m); }
    } else if ((m = s.match(re(`(\\d{1,2})\\s+(${MONTHS_GEN.join('|')})(?:\\s+(\\d{4}))?`)))) {
      const mi = MONTHS_GEN.indexOf(m[2].toLowerCase());
      const d = new Date(m[3] ? +m[3] : today.getFullYear(), mi, +m[1]);
      if (d.getMonth() === mi) { date = d; take(m); }
    } else {
      for (let i = 0; i < 7 && !date; i++) {
        const words = WD_WORDS[i].join('|');
        if ((m = s.match(re(`(?:во?\\s+)?(?:${words})`)))) {
          const diff = (i - weekday(today) + 7) % 7;
          date = addDays(today, diff);
          take(m);
        }
      }
    }

    // Время: 14:00, 9:30, «в 9», «в 14 часов»
    if ((m = s.match(re('(?:в\\s+)?([01]?\\d|2[0-3]):([0-5]\\d)')))) { hour = +m[1]; take(m); }
    else if ((m = s.match(re('в\\s+([01]?\\d|2[0-3])(?:\\s*(?:ч|час|часа|часов))?')))) { hour = +m[1]; take(m); }
  }

  const text = s.replace(/\s+/g, ' ').trim();
  const d = date || base;
  return {
    text,
    color,
    entry: hour != null
      ? { kind: 'task', ptype: 'day', pkey: dayKey(d), hour, text, color }
      : { kind: 'plan', ptype, pkey: periodKey(ptype, d), text, color },
    date: d,
    hour,
    ptype,
  };
}

const WD_ACC = ['понедельник', 'вторник', 'среду', 'четверг', 'пятницу', 'субботу', 'воскресенье'];

/** Человекочитаемое описание, куда попадёт запись */
export function describeQuick(p) {
  const d = p.date;
  if (p.hour != null) return `Задача · ${WEEKDAYS[weekday(d)]}, ${d.getDate()} ${MONTHS_GEN[d.getMonth()]} · ${pad(p.hour)}:00`;
  switch (p.ptype) {
    case 'week': return `План на неделю ${isoWeek(startOfWeek(d))}`;
    case 'month': return `План на ${MONTHS[d.getMonth()].toLowerCase()} ${d.getFullYear()}`;
    case 'year': return `План на ${d.getFullYear()} год`;
    default: return `План на ${WD_ACC[weekday(d)]}, ${d.getDate()} ${MONTHS_GEN[d.getMonth()]}`;
  }
}
