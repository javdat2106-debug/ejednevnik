import { dayItems, index, plansFor } from '../lib/store';
import { MONTHS, MONTHS_GEN, dayKey, daysInMonth, pad, sameDay, weekday } from '../lib/dates';
import { clock, cls, cursor, go } from '../lib/ui';
import { PlanLines } from '../components/Entries';

const WD1 = ['П', 'В', 'С', 'Ч', 'П', 'С', 'В'];

function MiniMonth({ y, m, now }) {
  const first = new Date(y, m, 1);
  const offset = weekday(first);
  const n = daysInMonth(y, m);
  const monthPlans = plansFor('month', `${y}-${pad(m + 1)}`);
  return (
    <div class="mini">
      <div class="mini-head">
        <button onClick={() => go('month', first)} title="Открыть месяц">{MONTHS[m]}</button>
        {monthPlans.length > 0 && <span class="badge" title="Планов на месяц">{monthPlans.length}</span>}
      </div>
      <div class="mdays">
        {WD1.map((w, i) => <span key={i} class={cls('wd', i > 4 && 'weekend')}>{w}</span>)}
        {offset > 0 && <span style={{ gridColumn: `span ${offset}` }} />}
        {Array.from({ length: n }, (_, i) => {
          const d = new Date(y, m, i + 1);
          const items = dayItems(dayKey(d));
          const lvl = items.length === 0 ? 0 : items.length < 3 ? 1 : items.length < 6 ? 2 : 3;
          const allDone = items.length > 0 && items.every((e) => e.done);
          return (
            <button key={i} class={cls('d', lvl && 'lvl' + lvl, allDone && 'alldone', sameDay(d, now) && 'today', weekday(d) > 4 && 'weekend')}
              title={`${i + 1} ${MONTHS_GEN[m]}${items.length ? ` — записей: ${items.length}` : ''}`}
              onClick={() => go('day', d)}>{i + 1}</button>
          );
        })}
      </div>
    </div>
  );
}

export function YearView() {
  void index.value;
  const y = cursor.value.getFullYear();
  const now = clock.value;
  return (
    <>
      <PlanLines ptype="year" pkey={String(y)} title={`Планы на ${y} год`} minLines={5} />
      <section class="year">
        <div class="sec-head">
          <h3>Календарь года</h3>
          <span class="legend">
            <i class="d lvl1" /> 1–2 <i class="d lvl2" /> 3–5 <i class="d lvl3" /> 6+ <i class="d alldone" /> всё выполнено
          </span>
        </div>
        <div class="ygrid">
          {Array.from({ length: 12 }, (_, m) => <MiniMonth key={m} y={y} m={m} now={now} />)}
        </div>
      </section>
    </>
  );
}
