import { useRef, useState } from 'preact/hooks';
import { addEntry, carryOver, index, plansFor, tasksFor } from '../lib/store';
import { HOURS, MONTHS, dayKey, pad, periodKey, sameDay } from '../lib/dates';
import { clock, cls, cursor, go } from '../lib/ui';
import { NIGHT_END, collapseNight, showContext } from '../lib/settings';
import { DraftLine, EntryRow, PlanLines, Progress, dropProps } from '../components/Entries';

function HourRow({ dk, hour, isNow }) {
  const items = tasksFor(dk, hour);
  const ref = useRef();
  return (
    <div class={cls('hour droppable', isNow && 'now', items.length && 'busy')}
      {...dropProps({ kind: 'task', ptype: 'day', pkey: dk, hour })}>
      <div class="hlabel" onClick={() => ref.current?.focus()}>{pad(hour)}:00</div>
      <ul class="lines">
        {items.map((e) => <EntryRow key={e.id} e={e} onEnter={() => ref.current?.focus()} />)}
        <DraftLine inputRef={ref} className="hdraft" placeholder="Добавить задачу"
          onAdd={(t) => addEntry({ kind: 'task', ptype: 'day', pkey: dk, hour, text: t })} />
      </ul>
    </div>
  );
}

/** Планы недели и месяца — чтобы видеть цели, планируя день */
function ContextPlans({ d }) {
  const week = plansFor('week', periodKey('week', d));
  const month = plansFor('month', periodKey('month', d));
  if (!week.length && !month.length) return null;
  const open = showContext.value;
  return (
    <aside class={cls('context', open && 'open')}>
      <button class="ctx-toggle" onClick={() => { showContext.value = !open; }} aria-expanded={open}>
        <span class="chev">{open ? '▾' : '▸'}</span> Цели недели и месяца
        <small>{week.filter((e) => !e.done).length + month.filter((e) => !e.done).length} открыто</small>
      </button>
      {open && (
        <div class="ctx-cols">
          {week.length > 0 && (
            <div>
              <button class="ctx-title" onClick={() => go('week', d)}>Неделя →</button>
              <ul class="lines">{week.map((e) => <EntryRow key={e.id} e={e} compact list={week} />)}</ul>
            </div>
          )}
          {month.length > 0 && (
            <div>
              <button class="ctx-title" onClick={() => go('month', d)}>{MONTHS[d.getMonth()]} →</button>
              <ul class="lines">{month.map((e) => <EntryRow key={e.id} e={e} compact list={month} />)}</ul>
            </div>
          )}
        </div>
      )}
    </aside>
  );
}

export function DayView() {
  const d = cursor.value;
  const dk = dayKey(d);
  const now = clock.value;
  const isToday = sameDay(d, now);
  const [nightOpen, setNightOpen] = useState(false);

  void index.value; // подписка на изменения
  const tasks = [];
  for (const h of HOURS) tasks.push(...tasksFor(dk, h));
  const done = tasks.filter((e) => e.done).length;

  const nightEmpty = HOURS.slice(0, NIGHT_END).every((h) => !tasksFor(dk, h).length && !(isToday && now.getHours() === h));
  const hideNight = collapseNight.value && nightEmpty && !nightOpen;

  return (
    <>
      <ContextPlans d={d} />
      <PlanLines ptype="day" pkey={dk} title="Планы на день" />
      <section class="hours">
        <div class="sec-head">
          <h3>Задачи по часам</h3>
          <Progress done={done} total={tasks.length} />
          {tasks.length > done && (
            <button class="link" onClick={() => carryOver(tasks)}>Перенести невыполненное на завтра →</button>
          )}
        </div>
        {hideNight && (
          <button class="night-row" onClick={() => setNightOpen(true)}>
            <span class="hlabel">00–0{NIGHT_END - 1}</span><span>ночные часы свёрнуты — показать</span>
          </button>
        )}
        {HOURS.filter((h) => !hideNight || h >= NIGHT_END).map((h) => (
          <HourRow key={h} dk={dk} hour={h} isNow={isToday && now.getHours() === h} />
        ))}
      </section>
    </>
  );
}
