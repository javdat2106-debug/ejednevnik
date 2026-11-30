import { signal, effect } from '@preact/signals';

const LS = 'ejednevnik:settings';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(LS)) || {}; } catch {}

/** Сворачивать пустые ночные часы 00–06 */
export const collapseNight = signal(!!saved.collapseNight);
/** Напоминания о задачах */
export const remindOn = signal(!!saved.remindOn);
/** За сколько минут напоминать */
export const remindLead = signal(saved.remindLead ?? 10);
/** Показывать планы недели и месяца в виде «День» */
export const showContext = signal(saved.showContext ?? true);

effect(() => {
  const v = {
    collapseNight: collapseNight.value, remindOn: remindOn.value,
    remindLead: remindLead.value, showContext: showContext.value,
  };
  try { localStorage.setItem(LS, JSON.stringify(v)); } catch {}
});

export const NIGHT_END = 6; // часы 0..5 считаются ночными
