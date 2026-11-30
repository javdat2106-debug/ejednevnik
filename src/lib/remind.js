import { effect } from '@preact/signals';
import { dayItems } from './store';
import { dayKey, pad } from './dates';
import { remindLead, remindOn } from './settings';

/*
 * Напоминания о задачах по часам: системное уведомление за N минут до начала часа.
 * Работают, пока ежедневник открыт (вкладка или установленное приложение).
 */

const LS = 'ejednevnik:notified';
let notified = {};
try { notified = JSON.parse(localStorage.getItem(LS)) || {}; } catch {}

export const notifySupported = typeof window !== 'undefined' && 'Notification' in window;

export async function enableReminders() {
  if (!notifySupported) return 'unsupported';
  let perm = Notification.permission;
  if (perm === 'default') perm = await Notification.requestPermission();
  remindOn.value = perm === 'granted';
  return perm;
}

async function show(title, body, tag) {
  const opts = { body, tag, icon: '/icon.svg', badge: '/icon.svg' };
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) return reg.showNotification(title, opts);
  } catch {}
  new Notification(title, opts);
}

function check() {
  if (!remindOn.value || !notifySupported || Notification.permission !== 'granted') return;
  const now = new Date();
  const dk = dayKey(now);
  const lead = remindLead.value * 60_000;
  for (const e of dayItems(dk)) {
    if (e.kind !== 'task' || e.done || e.hour == null || !e.text.trim()) continue;
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), e.hour).getTime();
    const key = `${e.id}|${e.pkey}|${e.hour}`;
    if (notified[key]) continue;
    if (now.getTime() >= start - lead && now.getTime() < start + 30 * 60_000) {
      notified[key] = dk;
      const mins = Math.round((start - now.getTime()) / 60_000);
      show(`${pad(e.hour)}:00 — ${e.text}`, mins > 0 ? `Через ${mins} мин.` : 'Пора начинать', e.id);
    }
  }
  // чистим старые отметки
  for (const k of Object.keys(notified)) if (notified[k] !== dk) delete notified[k];
  try { localStorage.setItem(LS, JSON.stringify(notified)); } catch {}
}

export function initReminders() {
  setInterval(check, 30_000);
  effect(() => { if (remindOn.value) check(); });
}
