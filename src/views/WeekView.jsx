import { useEffect, useRef, useState } from 'preact/hooks';
import { addEntry, index, plansFor, tasksFor } from '../lib/store';
import { HOURS, WD_SHORT, addDays, dayKey, pad, sameDay, startOfWeek, MONTHS_GEN } from '../lib/dates';
import { clock, cls, cursor, go } from '../lib/ui';
import { NIGHT_END, collapseNight } from '../lib/settings';
import { DraftLine, EntryRow, PlanLines, dropProps } from '../components/Entries';

function WeekCell({ dk, hour, kind, today, now }) {
  const items = kind === 'plan' ? plansFor('day', dk) : tasksFor(dk, hour);
  const [adding, setAdding] = useState(false);
  const ref = useRef();
  useEffect(() => { if (adding) ref.current?.focus(); }, [adding]);
  const target = kind === 'plan'
    ? { kind: 'plan', ptype: 'day', pkey: dk }
    : { kind: 'task', ptype: 'day', pkey: dk, hour };
  return (
    <div
      class={cls('wcell droppable', today && 'today', now && 'now', kind === 'plan' && 'wplan')}
      onClick={(ev) => { if (!ev.target.closest('.entry')) setAdding(true); }}
      {...dropProps(target)}
    >
      <ul class="lines">
        {items.map((e) => <EntryRow key={e.id} e={e} compact list={items} />)}
        {adding && (
          <DraftLine compact inputRef={ref} placeholder={kind === 'plan' ? 'План дня…' : 'Задача…'} onClose={() => setAdding(false)}
            onAdd={(t) => addEntry({ ...target, text: t })} />
        )}
      </ul>
    </div>
  );
}

export function WeekView() {
  const mon = startOfWeek(cursor.value);
  const days = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const keys = days.map(dayKey);
  const now = clock.value;
  const todayIdx = days.findIndex((d) => sameDay(d, now));
  const [nightOpen, setNightOpen] = useState(false);

  void index.value;
  const nightEmpty = HOURS.slice(0, NIGHT_END).every((h) =>
    keys.every((k) => !tasksFor(k, h).length) && !(todayIdx >= 0 && now.getHours() === h));
  const hideNight = collapseNight.value && nightEmpty && !nightOpen;
  const hours = HOURS.filter((h) => !hideNight || h >= NIGHT_END);

  return (
    <>
      <PlanLines ptype="week" pkey={dayKey(mon)} title="Планы на неделю" />
      <section class="week">
        <div class="sec-head"><h3>Задачи по часам</h3><span class="hint">Нажмите на ячейку, чтобы добавить; задачи можно перетаскивать</span></div>
        <div class="scroll-x">
          <div class="wgrid">
            <div class="wcorner" />
            {days.map((d, i) => (
              <button key={i} class={cls('whead', i === todayIdx && 'today', i > 4 && 'weekend')} onClick={() => go('day', d)}
                title={`Открыть ${d.getDate()} ${MONTHS_GEN[d.getMonth()]}`}>
                <span>{WD_SHORT[i]}</span><b>{d.getDate()}</b>
              </button>
            ))}
            <div class="wlabel">план</div>
            {keys.map((k, i) => <WeekCell key={'p' + k} dk={k} kind="plan" today={i === todayIdx} />)}
            {hideNight && (
              <button class="wnight" onClick={() => setNightOpen(true)}>00–0{NIGHT_END - 1} · ночные часы свёрнуты — показать</button>
            )}
            {hours.map((h) => [
              <div key={'l' + h} class={cls('wlabel', todayIdx >= 0 && now.getHours() === h && 'now')}>{pad(h)}:00</div>,
              ...keys.map((k, i) => (
                <WeekCell key={k + h} dk={k} hour={h} kind="task" today={i === todayIdx}
                  now={i === todayIdx && now.getHours() === h} />
              )),
            ])}
          </div>
        </div>
      </section>
    </>
  );
}
