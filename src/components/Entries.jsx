import { useEffect, useRef, useState } from 'preact/hooks';
import {
  addEntry, carryOver, moveNext, moveTo, plansFor, removeEntry, setColor, shiftHour, swapWith, toggleDone, updateEntry,
} from '../lib/store';
import { NEXT_LABEL } from '../lib/dates';
import { cls } from '../lib/ui';

export const COLORS = [
  { id: null, name: 'Без метки' },
  { id: 'red', name: 'Важно' },
  { id: 'orange', name: 'Срочно' },
  { id: 'green', name: 'Можно позже' },
  { id: 'blue', name: 'Работа' },
  { id: 'violet', name: 'Личное' },
];

/* ---------- перетаскивание ---------- */

export const DRAG_TYPE = 'application/x-ejednevnik';

/** Свойства для зоны, куда можно бросить запись. target — новые поля записи. */
export function dropProps(target) {
  return {
    onDragOver: (ev) => {
      if (!ev.dataTransfer.types.includes(DRAG_TYPE)) return;
      ev.preventDefault();
      ev.dataTransfer.dropEffect = 'move';
      ev.currentTarget.classList.add('drop');
    },
    onDragLeave: (ev) => {
      if (!ev.currentTarget.contains(ev.relatedTarget)) ev.currentTarget.classList.remove('drop');
    },
    onDrop: (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      ev.currentTarget.classList.remove('drop');
      const id = ev.dataTransfer.getData(DRAG_TYPE);
      if (id) moveTo(id, target);
    },
  };
}

function Grip({ e }) {
  return (
    <span
      class="grip"
      draggable="true"
      title="Перетащите в другой час или день"
      aria-hidden="true"
      onDragStart={(ev) => {
        ev.dataTransfer.setData(DRAG_TYPE, e.id);
        ev.dataTransfer.setData('text/plain', e.text);
        ev.dataTransfer.effectAllowed = 'move';
        const row = ev.currentTarget.closest('.entry');
        if (row) ev.dataTransfer.setDragImage(row, 16, 14);
        document.body.classList.add('dragging');
      }}
      onDragEnd={() => document.body.classList.remove('dragging')}
    >⠿</span>
  );
}

/* ---------- клавиатура ---------- */

/** Перейти к соседней строке (↑/↓) */
export function focusLine(from, dir) {
  const all = [...document.querySelectorAll('main input.text')].filter((i) => i.offsetParent);
  const next = all[all.indexOf(from) + dir];
  if (next) {
    next.focus();
    const len = next.value.length;
    next.setSelectionRange(len, len);
  }
}

/** Вернуть курсор в запись после того, как она перерисовалась в другом месте */
function refocus(id, tries = 6) {
  setTimeout(() => {
    const el = document.querySelector(`[data-id="${id}"] input.text`);
    if (el && el.isConnected) {
      el.focus();
      if (document.activeElement === el) {
        const len = el.value.length;
        el.setSelectionRange(len, len);
        return;
      }
    }
    if (tries > 0) refocus(id, tries - 1);
  }, 16);
}

const CheckIcon = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-6.5" /></svg>
);

function ColorPicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef();
  useEffect(() => {
    if (!open) return;
    const h = (ev) => { if (!ref.current?.contains(ev.target)) setOpen(false); };
    document.addEventListener('pointerdown', h);
    return () => document.removeEventListener('pointerdown', h);
  }, [open]);
  const current = COLORS.find((c) => c.id === value) || COLORS[0];
  return (
    <span class="cpick" ref={ref}>
      <button class={cls('act dot', value && 'c-' + value)} title={`Метка: ${current.name} (Alt+0…5)`} aria-label="Цветная метка"
        aria-expanded={open} onClick={() => setOpen(!open)} />
      {open && (
        <span class="palette" role="menu">
          {COLORS.map((c, i) => (
            <button key={c.id || 'none'} role="menuitem" class={cls('swatch', c.id && 'c-' + c.id, c.id === value && 'sel')}
              title={`${c.name} (Alt+${i})`} aria-label={c.name} onClick={() => { onChange(c.id); setOpen(false); }} />
          ))}
        </span>
      )}
    </span>
  );
}

/** Одна строка-запись (план или задача). list — соседние записи (для Alt+↑/↓ у планов). */
export function EntryRow({ e, compact, onEnter, list }) {
  const onKeyDown = (ev) => {
    const k = ev.key;
    const ctrl = ev.ctrlKey || ev.metaKey;
    const input = ev.currentTarget;
    if (k === 'Enter' && ctrl) { ev.preventDefault(); toggleDone(e); return; }
    if (k === 'Enter') { ev.preventDefault(); onEnter ? onEnter() : focusLine(input, 1); return; }
    if (ev.altKey && /^Digit[0-5]$/.test(ev.code)) { ev.preventDefault(); setColor(e, COLORS[+ev.code.slice(5)].id); return; }
    if (ev.altKey && k === 'ArrowRight') { ev.preventDefault(); if (!e.done) { focusLine(input, 1); moveNext(e); } return; }
    if (ev.altKey && (k === 'ArrowUp' || k === 'ArrowDown')) {
      ev.preventDefault();
      const d = k === 'ArrowUp' ? -1 : 1;
      if (e.kind === 'task') shiftHour(e, d);
      else if (list) swapWith(list, e, d);
      refocus(e.id);
      return;
    }
    if (!ev.altKey && !ctrl && (k === 'ArrowUp' || k === 'ArrowDown')) { ev.preventDefault(); focusLine(input, k === 'ArrowUp' ? -1 : 1); return; }
    if (k === 'Delete' && ev.shiftKey) { ev.preventDefault(); focusLine(input, 1); removeEntry(e.id); return; }
    if (k === 'Backspace' && !input.value) { ev.preventDefault(); focusLine(input, -1); removeEntry(e.id); return; }
    if (k === 'Escape') input.blur();
  };

  return (
    <li class={cls('entry', e.done && 'done', e.color && 'c-' + e.color, compact && 'compact')} data-id={e.id}>
      {!compact && <Grip e={e} />}
      <button class="check" onClick={() => toggleDone(e)} aria-pressed={e.done} title="Выполнено (Ctrl+Enter)"
        aria-label={e.done ? 'Отметить как невыполненное' : 'Отметить как выполненное'}>
        <CheckIcon />
      </button>
      <input
        class="text"
        value={e.text}
        aria-label="Текст записи"
        onInput={(ev) => updateEntry(e.id, { text: ev.currentTarget.value })}
        onKeyDown={onKeyDown}
        onBlur={(ev) => { if (!ev.currentTarget.value.trim()) removeEntry(e.id); }}
      />
      <span class="actions">
        {compact && <Grip e={e} />}
        {!compact && <ColorPicker value={e.color} onChange={(c) => setColor(e, c)} />}
        {!e.done && (
          <button class="act" title={`Перенести ${NEXT_LABEL[e.ptype]} (Alt+→)`} aria-label={`Перенести ${NEXT_LABEL[e.ptype]}`}
            onClick={() => moveNext(e)}>→</button>
        )}
        <button class="act del" title="Удалить (Shift+Delete)" aria-label="Удалить" onClick={() => removeEntry(e.id)}>×</button>
      </span>
    </li>
  );
}

/** Пустая строка для новой записи */
export function DraftLine({ placeholder, onAdd, inputRef, className, onClose, compact }) {
  const [v, setV] = useState('');
  const commit = () => {
    const t = v.trim();
    if (t) { onAdd(t); setV(''); }
  };
  return (
    <li class={cls('entry draft', compact && 'compact', className)}>
      <span class="check ghost" aria-hidden="true" />
      <input
        ref={inputRef}
        class="text"
        value={v}
        placeholder={placeholder}
        aria-label={placeholder}
        onInput={(ev) => setV(ev.currentTarget.value)}
        onKeyDown={(ev) => {
          if (ev.key === 'Enter') { ev.preventDefault(); commit(); }
          else if (ev.key === 'Escape') { setV(''); ev.currentTarget.blur(); }
          else if ((ev.key === 'ArrowUp' || ev.key === 'ArrowDown') && !ev.altKey && !ev.ctrlKey) {
            ev.preventDefault();
            commit();
            focusLine(ev.currentTarget, ev.key === 'ArrowUp' ? -1 : 1);
          }
        }}
        onBlur={() => { commit(); onClose?.(); }}
      />
    </li>
  );
}

export function Progress({ done, total }) {
  if (!total) return null;
  const pct = Math.round((done / total) * 100);
  return (
    <span class="progress" title={`Выполнено ${done} из ${total}`}>
      <span class="bar"><i style={{ width: pct + '%' }} /></span>
      {done}/{total}
    </span>
  );
}

/** Линованный блок «планы на период» */
export function PlanLines({ ptype, pkey, title, minLines = 4 }) {
  const items = plansFor(ptype, pkey);
  const ref = useRef();
  const done = items.filter((e) => e.done).length;
  const undone = items.length - done;
  const fillers = Math.max(0, minLines - items.length - 1);
  return (
    <section class="plans droppable" {...dropProps({ kind: 'plan', ptype, pkey })}>
      <div class="sec-head">
        <h3>{title}</h3>
        <Progress done={done} total={items.length} />
        {undone > 0 && (
          <button class="link" onClick={() => carryOver(items)}>Перенести невыполненное {NEXT_LABEL[ptype]} →</button>
        )}
      </div>
      <ul class="lines">
        {items.map((e) => <EntryRow key={e.id} e={e} list={items} onEnter={() => ref.current?.focus()} />)}
        <DraftLine inputRef={ref} placeholder="Запишите план…" onAdd={(t) => addEntry({ kind: 'plan', ptype, pkey, text: t })} />
        {Array.from({ length: fillers }, (_, i) => (
          <li key={'f' + i} class="entry filler" onClick={() => ref.current?.focus()} />
        ))}
      </ul>
    </section>
  );
}
