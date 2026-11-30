import { signal, effect } from '@preact/signals';
import { today, shiftDate } from './dates';

const LS_VIEW = 'ejednevnik:view';
const VIEWS_IDS = ['day', 'week', 'month', 'year'];

function initialView() {
  try {
    const v = localStorage.getItem(LS_VIEW);
    return VIEWS_IDS.includes(v) ? v : 'day';
  } catch {
    return 'day';
  }
}

export const VIEWS = [['day', 'День'], ['week', 'Неделя'], ['month', 'Месяц'], ['year', 'Год']];
export const view = signal(initialView());
export const cursor = signal(today());
export const searchOpen = signal(false);
export const quickOpen = signal(false);
export const helpOpen = signal(false);
/** «Часы» — чтобы подсветка сегодняшнего дня и текущего часа обновлялась сама */
export const clock = signal(new Date());
setInterval(() => { clock.value = new Date(); }, 30_000);

effect(() => {
  try { localStorage.setItem(LS_VIEW, view.value); } catch {}
});

export function go(v, date) {
  if (date) cursor.value = date;
  if (v) view.value = v;
  window.scrollTo({ top: 0 });
}
export const step = (n) => { cursor.value = shiftDate(view.value, cursor.value, n); };
export const stepYear = (n) => { cursor.value = shiftDate('year', cursor.value, n); };
export const goToday = () => { cursor.value = today(); };

export const cls = (...a) => a.filter(Boolean).join(' ');
