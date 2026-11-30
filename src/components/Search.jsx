import { useEffect, useRef, useState } from 'preact/hooks';
import { index } from '../lib/store';
import { entryLabel, keyToDate } from '../lib/dates';
import { cls, go, searchOpen } from '../lib/ui';

const KIND = { plan: 'план', task: 'задача' };

function Highlight({ text, q }) {
  const i = text.toLowerCase().indexOf(q);
  if (i < 0 || !q) return text;
  return <>{text.slice(0, i)}<mark>{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>;
}

export function Search() {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const ref = useRef();
  useEffect(() => { ref.current?.focus(); }, []);

  const query = q.trim().toLowerCase();
  const results = query
    ? index.value.active
        .filter((e) => e.text.toLowerCase().includes(query))
        .sort((a, b) => (a.pkey < b.pkey ? 1 : a.pkey > b.pkey ? -1 : (a.hour ?? -1) - (b.hour ?? -1)))
        .slice(0, 100)
    : [];

  const close = () => { searchOpen.value = false; };
  const open = (e) => { close(); go(e.ptype, keyToDate(e.pkey)); };

  return (
    <div class="overlay" onPointerDown={(ev) => { if (ev.target === ev.currentTarget) close(); }}>
      <div class="search" role="dialog" aria-label="Поиск по записям">
        <input
          ref={ref}
          value={q}
          placeholder="Поиск по всем записям…"
          onInput={(ev) => { setQ(ev.currentTarget.value); setSel(0); }}
          onKeyDown={(ev) => {
            if (ev.key === 'Escape') close();
            else if (ev.key === 'ArrowDown') { ev.preventDefault(); setSel(Math.min(sel + 1, results.length - 1)); }
            else if (ev.key === 'ArrowUp') { ev.preventDefault(); setSel(Math.max(sel - 1, 0)); }
            else if (ev.key === 'Enter' && results[sel]) open(results[sel]);
          }}
        />
        <ul class="results">
          {query && !results.length && <li class="empty">Ничего не найдено</li>}
          {!query && <li class="empty">Введите слово — найдём его в планах и задачах за все годы</li>}
          {results.map((e, i) => (
            <li key={e.id}>
              <button class={cls('res', i === sel && 'sel', e.done && 'done', e.color && 'c-' + e.color)}
                onClick={() => open(e)} onMouseEnter={() => setSel(i)}>
                <span class="rtext"><i class="mdot" /><span><Highlight text={e.text} q={query} /></span></span>
                <span class="rmeta">{KIND[e.kind]} · {entryLabel(e)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
