import { useEffect, useRef, useState } from 'preact/hooks';
import { addEntry, showToast, toast, undo } from '../lib/store';
import { describeQuick, parseQuick } from '../lib/quick';
import { cls, cursor, go, helpOpen, quickOpen } from '../lib/ui';
import { COLORS } from './Entries';

function useEscape(close) {
  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    window.addEventListener('keydown', h, true);
    return () => window.removeEventListener('keydown', h, true);
  }, []);
}

/* ---------- быстрое добавление (N) ---------- */

const EXAMPLES = [
  'завтра 14:00 встреча с командой !',
  'в пятницу в 9 позвонить в банк #работа',
  '25.12 купить подарки #личное',
  'на следующей неделе сдать отчёт',
  'в этом месяце записаться к врачу',
];

export function QuickAdd() {
  const [v, setV] = useState('');
  const ref = useRef();
  useEffect(() => { ref.current?.focus(); const t = setTimeout(() => ref.current?.focus(), 50); return () => clearTimeout(t); }, []);
  const close = () => { quickOpen.value = false; };
  useEscape(close);

  const p = v.trim() ? parseQuick(v, cursor.value) : null;
  const color = p?.color ? COLORS.find((c) => c.id === p.color) : null;

  const submit = (stay) => {
    if (!p || !p.text) return;
    addEntry(p.entry);
    showToast(`Добавлено: ${describeQuick(p).toLowerCase()}`);
    setV('');
    if (!stay) {
      close();
      go(p.entry.kind === 'task' ? 'day' : p.ptype, p.date);
    }
  };

  return (
    <div class="overlay" onPointerDown={(ev) => { if (ev.target === ev.currentTarget) close(); }}>
      <div class="search quick" role="dialog" aria-label="Быстрое добавление">
        <input
          ref={ref}
          value={v}
          placeholder="Что запланировать? Например: завтра 14:00 встреча !"
          onInput={(ev) => setV(ev.currentTarget.value)}
          onKeyDown={(ev) => { if (ev.key === 'Enter') { ev.preventDefault(); submit(ev.shiftKey); } }}
        />
        <div class="quick-body">
          {p && p.text ? (
            <div class={cls('preview', color && 'c-' + color.id)}>
              <i class="mdot" />
              <div>
                <b>{p.text}</b>
                <small>{describeQuick(p)}{color ? ` · ${color.name}` : ''}</small>
              </div>
            </div>
          ) : (
            <div class="quick-help">
              <p>Пишите как обычно — дата, время и метка распознаются сами:</p>
              <ul>
                {EXAMPLES.map((x) => (
                  <li key={x}><button onClick={() => { setV(x); ref.current?.focus(); }}>{x}</button></li>
                ))}
              </ul>
              <p class="tags">
                Дата: <code>сегодня</code> <code>завтра</code> <code>в пятницу</code> <code>через 3 дня</code> <code>25.12</code> <code>3 марта</code>
                <br />Время: <code>14:00</code> <code>в 9</code> — без времени будет план
                <br />Метка: <code>!</code> <code>#срочно</code> <code>#позже</code> <code>#работа</code> <code>#личное</code>
              </p>
            </div>
          )}
          <div class="quick-keys"><kbd>Enter</kbd> добавить и открыть · <kbd>Shift</kbd>+<kbd>Enter</kbd> добавить ещё · <kbd>Esc</kbd> закрыть</div>
        </div>
      </div>
    </div>
  );
}

/* ---------- справка по клавишам (?) ---------- */

const KEYS = [
  ['Общие', [
    [['N'], 'Быстрое добавление'],
    [['Ctrl', 'K'], 'Поиск (также /)'],
    [['D'], 'День'], [['W'], 'Неделя'], [['M'], 'Месяц'], [['Y'], 'Год'],
    [['←', '→'], 'Предыдущий / следующий период'],
    [['Shift', '←/→'], 'Предыдущий / следующий год'],
    [['T'], 'Сегодня'],
    [['Ctrl', 'Z'], 'Отменить удаление, перенос, отметку'],
    [['?'], 'Эта справка'],
  ]],
  ['В строке записи', [
    [['↑', '↓'], 'Перейти к строке выше / ниже'],
    [['Enter'], 'Новая строка'],
    [['Ctrl', 'Enter'], 'Выполнено / не выполнено'],
    [['Alt', '1…5'], 'Метка: важно, срочно, позже, работа, личное'],
    [['Alt', '0'], 'Убрать метку'],
    [['Alt', '↑/↓'], 'Задача на час раньше / позже, план — выше / ниже'],
    [['Alt', '→'], 'Перенести на следующий период'],
    [['Shift', 'Delete'], 'Удалить запись'],
    [['Backspace'], 'В пустой строке — удалить её'],
    [['Esc'], 'Выйти из строки'],
  ]],
];

export function Help() {
  const close = () => { helpOpen.value = false; };
  useEscape(close);
  return (
    <div class="overlay" onPointerDown={(ev) => { if (ev.target === ev.currentTarget) close(); }}>
      <div class="search help" role="dialog" aria-label="Горячие клавиши">
        <div class="help-head"><h3>Горячие клавиши</h3><button class="icon" onClick={close} aria-label="Закрыть">×</button></div>
        <div class="help-cols">
          {KEYS.map(([title, rows]) => (
            <section key={title}>
              <h4>{title}</h4>
              <dl>
                {rows.map(([keys, label]) => (
                  <div key={label} class="krow">
                    <dt>{keys.map((k, i) => <span key={i}>{i > 0 && '+'}<kbd>{k}</kbd></span>)}</dt>
                    <dd>{label}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
        <p class="help-foot">Мышью: перетаскивайте задачи за значок ⠿ между часами, днями недели и месяца.</p>
      </div>
    </div>
  );
}

/* ---------- всплывающее сообщение ---------- */

export function Toast() {
  const t = toast.value;
  useEffect(() => {
    if (!t) return;
    const timer = setTimeout(() => { if (toast.value === t) toast.value = null; }, t.canUndo ? 6000 : 3000);
    return () => clearTimeout(timer);
  }, [t]);
  if (!t) return null;
  return (
    <div class="toast" role="status" key={t.id}>
      <span>{t.label}</span>
      {t.canUndo && <button onClick={() => { toast.value = null; undo(); }}>Отменить <kbd>Ctrl+Z</kbd></button>}
    </div>
  );
}
