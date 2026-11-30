import { signal, computed } from '@preact/signals';
import { keyToDate, periodKey, shiftDate, NEXT_LABEL } from './dates';

/*
 * Локальное хранилище записей (offline-first).
 * Запись: { id, kind:'plan'|'task', ptype:'day'|'week'|'month'|'year', pkey, hour, text, done,
 *           color, pos, deleted, updated_at, dirty }
 * dirty=true — изменение ещё не отправлено на сервер.
 * Удаление мягкое (deleted=true), чтобы удаление тоже синхронизировалось.
 */

const LS_ENTRIES = 'ejednevnik:entries:v1';

function load() {
  try {
    return JSON.parse(localStorage.getItem(LS_ENTRIES)) || {};
  } catch {
    return {};
  }
}

export const entries = signal(load());

let saveTimer;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(LS_ENTRIES, JSON.stringify(entries.value));
    } catch (err) {
      console.error('Не удалось сохранить локально', err);
    }
  }, 150);
}
window.addEventListener('beforeunload', () => {
  clearTimeout(saveTimer);
  try { localStorage.setItem(LS_ENTRIES, JSON.stringify(entries.value)); } catch {}
});

let onLocalChange = () => {};
export const setOnLocalChange = (fn) => { onLocalChange = fn; };

function commit(map) {
  entries.value = map;
  persist();
}

const nowIso = () => new Date().toISOString();

function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/* ---------- всплывающие сообщения и отмена ---------- */

/** { label, canUndo, id } */
export const toast = signal(null);
export const showToast = (label, canUndo = false) => { toast.value = { label, canUndo, id: Date.now() }; };

const undoStack = [];
/** Запомнить состояние записей до изменения. silent — без всплывающего сообщения. */
function remember(ids, label, silent = false) {
  const items = ids.map((id) => entries.value[id]).filter(Boolean).map((e) => ({ ...e }));
  if (!items.length) return;
  undoStack.push({ label, items });
  if (undoStack.length > 50) undoStack.shift();
  if (!silent) showToast(label, true);
}

export function undo() {
  const s = undoStack.pop();
  if (!s) { showToast('Нечего отменять'); return false; }
  const m = { ...entries.value };
  const ts = nowIso();
  for (const e of s.items) m[e.id] = { ...e, updated_at: ts, dirty: true };
  commit(m);
  onLocalChange();
  showToast(`Отменено: ${s.label.toLowerCase()}`);
  return true;
}

/* ---------- изменения ---------- */

export function addEntry(partial) {
  const e = {
    id: uuid(), kind: 'task', ptype: 'day', pkey: '', hour: null, text: '', done: false,
    color: null, pos: Date.now(), deleted: false,
    ...partial,
    updated_at: nowIso(), dirty: true,
  };
  commit({ ...entries.value, [e.id]: e });
  onLocalChange();
  return e.id;
}

/** undo: { label, silent } — запомнить для Ctrl+Z */
export function updateEntry(id, patch, undoOpts) {
  const old = entries.value[id];
  if (!old) return;
  if (undoOpts) remember([id], undoOpts.label, undoOpts.silent);
  commit({ ...entries.value, [id]: { ...old, ...patch, updated_at: nowIso(), dirty: true } });
  onLocalChange();
}

export function removeEntry(id) {
  const e = entries.value[id];
  if (!e || e.deleted) return;
  updateEntry(id, { deleted: true }, e.text.trim() ? { label: 'Запись удалена' } : undefined);
}

export const toggleDone = (e) =>
  updateEntry(e.id, { done: !e.done }, { label: e.done ? 'Снята отметка' : 'Отмечено выполненным', silent: true });

export const setColor = (e, color) => updateEntry(e.id, { color }, { label: 'Метка изменена', silent: true });

export function nextKey(ptype, pkey, n = 1) {
  return periodKey(ptype, shiftDate(ptype, keyToDate(pkey), n));
}

export function moveNext(e) {
  updateEntry(e.id, { pkey: nextKey(e.ptype, e.pkey), pos: Date.now() }, { label: `Перенесено ${NEXT_LABEL[e.ptype]}` });
}

/** Сдвинуть задачу на час раньше/позже */
export function shiftHour(e, d) {
  if (e.kind !== 'task') return;
  const h = Math.min(23, Math.max(0, e.hour + d));
  if (h !== e.hour) updateEntry(e.id, { hour: h, pos: Date.now() }, { label: 'Время изменено', silent: true });
}

/** Поменять местами с соседней записью в списке */
export function swapWith(list, e, d) {
  const i = list.findIndex((x) => x.id === e.id);
  const other = list[i + d];
  if (!other) return;
  remember([e.id, other.id], 'Порядок изменён', true);
  const m = { ...entries.value };
  const ts = nowIso();
  m[e.id] = { ...m[e.id], pos: other.pos, updated_at: ts, dirty: true };
  m[other.id] = { ...m[other.id], pos: e.pos, updated_at: ts, dirty: true };
  commit(m);
  onLocalChange();
}

/** Переместить запись в другое место (перетаскивание) */
export function moveTo(id, target) {
  const e = entries.value[id];
  if (!e) return;
  const patch = { ...target, pos: Date.now() };
  if (patch.kind === 'plan') patch.hour = null;
  const same = Object.keys(target).every((k) => e[k] === target[k]);
  if (same) return;
  updateEntry(id, patch, { label: 'Запись перемещена' });
}

/** Перенести все невыполненные записи списка в следующий период одним изменением */
export function carryOver(list) {
  const todo = list.filter((e) => !e.done && !e.deleted);
  if (!todo.length) return;
  remember(todo.map((e) => e.id), `Перенесено записей: ${todo.length}`);
  const m = { ...entries.value };
  const ts = nowIso();
  let pos = Date.now();
  for (const e of todo) {
    m[e.id] = { ...m[e.id], pkey: nextKey(e.ptype, e.pkey), pos: pos++, updated_at: ts, dirty: true };
  }
  commit(m);
  onLocalChange();
}

/* ---------- резервная копия ---------- */

export function exportData() {
  const list = Object.values(entries.value).filter((e) => !e.deleted).map(({ dirty, ...e }) => e);
  return { app: 'ejednevnik', version: 1, exported_at: nowIso(), entries: list };
}

const KINDS = ['plan', 'task'], PTYPES = ['day', 'week', 'month', 'year'];
export function importData(data) {
  const list = Array.isArray(data) ? data : data?.entries;
  if (!Array.isArray(list)) throw new Error('В файле нет списка записей');
  const m = { ...entries.value };
  const ts = nowIso();
  let n = 0;
  for (const r of list) {
    if (!r || typeof r.id !== 'string' || !KINDS.includes(r.kind) || !PTYPES.includes(r.ptype) || typeof r.pkey !== 'string') continue;
    const cur = m[r.id];
    if (cur && !cur.deleted && Date.parse(cur.updated_at) >= Date.parse(r.updated_at)) continue;
    m[r.id] = {
      id: r.id, kind: r.kind, ptype: r.ptype, pkey: r.pkey,
      hour: r.kind === 'task' && Number.isInteger(r.hour) ? r.hour : null,
      text: String(r.text ?? ''), done: !!r.done, color: r.color ?? null,
      pos: Number(r.pos) || Date.now(), deleted: false, updated_at: ts, dirty: true,
    };
    n++;
  }
  commit(m);
  onLocalChange();
  return n;
}

/* ---------- для синхронизации ---------- */

export const getDirty = () => Object.values(entries.value).filter((e) => e.dirty);

export function markClean(list) {
  const m = { ...entries.value };
  let changed = false;
  for (const e of list) {
    const cur = m[e.id];
    if (cur && cur.dirty && cur.updated_at === e.updated_at) {
      m[e.id] = { ...cur, dirty: false };
      changed = true;
    }
  }
  if (changed) commit(m);
}

/** Слияние строк с сервера: побеждает более позднее изменение (last-write-wins) */
export function mergeRemote(rows) {
  const m = { ...entries.value };
  let changed = false;
  for (const r of rows) {
    const cur = m[r.id];
    const rt = Date.parse(r.updated_at);
    if (cur) {
      const lt = Date.parse(cur.updated_at);
      if (lt > rt) continue;
      if (lt === rt) {
        if (cur.dirty) { m[r.id] = { ...cur, dirty: false }; changed = true; }
        continue;
      }
    }
    m[r.id] = {
      id: r.id, kind: r.kind, ptype: r.ptype, pkey: r.pkey, hour: r.hour, text: r.text,
      done: r.done, color: r.color, pos: r.pos, deleted: r.deleted, updated_at: r.updated_at, dirty: false,
    };
    changed = true;
  }
  if (changed) commit(m);
}

export function clearLocal() {
  commit({});
}

/* ---------- индексы для отображения ---------- */

const EMPTY = [];
const byPos = (a, b) => a.pos - b.pos;

export const index = computed(() => {
  const plans = new Map(), tasks = new Map(), byDay = new Map(), active = [];
  const push = (map, k, e) => { const a = map.get(k); a ? a.push(e) : map.set(k, [e]); };
  for (const e of Object.values(entries.value)) {
    if (e.deleted) continue;
    active.push(e);
    if (e.kind === 'plan') {
      push(plans, `${e.ptype}|${e.pkey}`, e);
      if (e.ptype === 'day') push(byDay, e.pkey, e);
    } else {
      push(tasks, `${e.pkey}|${e.hour}`, e);
      push(byDay, e.pkey, e);
    }
  }
  plans.forEach((a) => a.sort(byPos));
  tasks.forEach((a) => a.sort(byPos));
  byDay.forEach((a) => a.sort((x, y) => (x.hour ?? -1) - (y.hour ?? -1) || x.pos - y.pos));
  return { plans, tasks, byDay, active };
});

export const plansFor = (ptype, pkey) => index.value.plans.get(`${ptype}|${pkey}`) || EMPTY;
export const tasksFor = (dayK, hour) => index.value.tasks.get(`${dayK}|${hour}`) || EMPTY;
export const dayItems = (dayK) => index.value.byDay.get(dayK) || EMPTY;
