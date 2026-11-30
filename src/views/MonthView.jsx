import { dayItems, index } from '../lib/store';
import { MONTHS, WD_SHORT, addDays, dayKey, isoWeek, pad, periodKey, sameDay, startOfWeek, daysInMonth, weekday } from '../lib/dates';
import { clock, cls, cursor, go } from '../lib/ui';
import { PlanLines, dropProps } from '../components/Entries';

const MAX_ITEMS = 3;

function DayCell({ d, inMonth, today }) {
  const items = dayItems(dayKey(d));
  const open = () => go('day', d);
  return (
    <div role="button" tabIndex={0} class={cls('mcell droppable', !inMonth && 'out', today && 'today', weekday(d) > 4 && 'weekend')}
      {...dropProps({ ptype: 'day', pkey: dayKey(d) })}
      onClick={open}onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(); } }}
      aria-label={`${d.getDate()}: записей ${items.length}`}>
      <span class="mnum">{d.getDate()}</span>
      <ul class="mitems">
        {items.slice(0, MAX_ITEMS).map((e) => (
          <li key={e.id} class={cls(e.done && 'done', e.color && 'c-' + e.color)}>
            <i class="mdot" />
            {e.hour != null && <time>{pad(e.hour)}</time>}
            <span>{e.text}</span>
          </li>
        ))}
      </ul>
      {items.length > MAX_ITEMS && <span class="more">ещё {items.length - MAX_ITEMS}</span>}
      {items.length > 0 && (
        <span class="mdots" aria-hidden="true">
          {items.slice(0, 4).map((e) => <i key={e.id} class={cls('mdot', e.color && 'c-' + e.color, e.done && 'done')} />)}
        </span>
      )}
    </div>
  );
}

export function MonthView() {
  void index.value;
  const c = cursor.value;
  const y = c.getFullYear(), m = c.getMonth();
  const first = new Date(y, m, 1);
  const start = startOfWeek(first);
  const weeks = Math.ceil((weekday(first) + daysInMonth(y, m)) / 7);
  const now = clock.value;

  return (
    <>
      <PlanLines ptype="month" pkey={periodKey('month', c)} title={`Планы на ${MONTHS[m].toLowerCase()}`} />
      <section class="month">
        <div class="sec-head"><h3>Календарь месяца</h3><span class="hint">Нажмите на день, чтобы открыть его</span></div>
        <div class="mgrid">
          <div class="mwd wk">нед</div>
          {WD_SHORT.map((w, i) => <div key={w} class={cls('mwd', i > 4 && 'weekend')}>{w}</div>)}
          {Array.from({ length: weeks }, (_, w) => {
            const ws = addDays(start, w * 7);
            return [
              <button key={'w' + w} class="mwk" title="Открыть неделю" onClick={() => go('week', ws)}>{isoWeek(ws)}</button>,
              ...Array.from({ length: 7 }, (_, i) => {
                const d = addDays(ws, i);
                return <DayCell key={dayKey(d)} d={d} inMonth={d.getMonth() === m} today={sameDay(d, now)} />;
              }),
            ];
          })}
        </div>
      </section>
    </>
  );
}
