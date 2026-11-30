import { useEffect, useRef, useState } from 'preact/hooks';
import { VIEWS, cls, cursor, goToday, helpOpen, quickOpen, searchOpen, step, stepYear, view, clock } from '../lib/ui';
import { dayKey, periodSubtitle, periodTitle, sameDay, startOfWeek, periodKey, today } from '../lib/dates';
import { signIn, signOut, supabase, syncError, syncNow, syncStatus, user } from '../lib/sync';
import { exportData, importData, showToast } from '../lib/store';
import { collapseNight, remindLead, remindOn, showContext } from '../lib/settings';
import { enableReminders, notifySupported } from '../lib/remind';

function useOutside(open, setOpen, ref) {
  useEffect(() => {
    if (!open) return;
    const h = (ev) => { if (!ref.current?.contains(ev.target)) setOpen(false); };
    const k = (ev) => { if (ev.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', h);
    document.addEventListener('keydown', k);
    return () => { document.removeEventListener('pointerdown', h); document.removeEventListener('keydown', k); };
  }, [open]);
}

function download(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Settings() {
  const [open, setOpen] = useState(false);
  const ref = useRef();
  const fileRef = useRef();
  useOutside(open, setOpen, ref);

  const onImport = async (ev) => {
    const f = ev.currentTarget.files?.[0];
    ev.currentTarget.value = '';
    if (!f) return;
    try {
      const n = importData(JSON.parse(await f.text()));
      showToast(`Импортировано записей: ${n}`);
    } catch (err) {
      showToast(`Не удалось импортировать: ${err.message}`);
    }
  };

  const toggleRemind = async () => {
    if (remindOn.value) { remindOn.value = false; return; }
    const r = await enableReminders();
    if (r === 'denied') showToast('Уведомления запрещены в настройках браузера');
    else if (r === 'unsupported') showToast('Браузер не поддерживает уведомления');
  };

  return (
    <div class="account" ref={ref}>
      <button class="icon" onClick={() => setOpen(!open)} aria-expanded={open} title="Настройки" aria-label="Настройки">
        <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="2.6" /><path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M4.7 15.3l1.4-1.4M13.9 6.1l1.4-1.4" /></svg>
      </button>
      {open && (
        <div class="menu settings">
          <label class="opt"><input type="checkbox" checked={collapseNight.value} onChange={() => { collapseNight.value = !collapseNight.value; }} />Сворачивать пустые ночные часы</label>
          <label class="opt"><input type="checkbox" checked={showContext.value} onChange={() => { showContext.value = !showContext.value; }} />Цели недели и месяца в дне</label>
          {notifySupported && (
            <label class="opt"><input type="checkbox" checked={remindOn.value} onChange={toggleRemind} />
              Напоминать за
              <select value={remindLead.value} onClick={(e) => e.stopPropagation()} onChange={(e) => { remindLead.value = +e.currentTarget.value; }}>
                {[0, 5, 10, 15, 30, 60].map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
              мин
            </label>
          )}
          <hr />
          <button onClick={() => { download(`ejednevnik-${dayKey(today())}.json`, JSON.stringify(exportData(), null, 2)); setOpen(false); }}>Скачать резервную копию</button>
          <button onClick={() => fileRef.current?.click()}>Восстановить из файла…</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onImport} />
          <hr />
          <button onClick={() => { setOpen(false); helpOpen.value = true; }}>Горячие клавиши <kbd>?</kbd></button>
        </div>
      )}
    </div>
  );
}

const STATUS = {
  idle: 'Готово к синхронизации',
  syncing: 'Синхронизация…',
  synced: 'Синхронизировано',
  offline: 'Нет сети — записи сохранены на устройстве',
  error: 'Ошибка синхронизации',
};

const SearchIcon = () => (
  <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="M13 13l4.5 4.5" /></svg>
);

function Account() {
  const [open, setOpen] = useState(false);
  const ref = useRef();
  useEffect(() => {
    if (!open) return;
    const h = (ev) => { if (!ref.current?.contains(ev.target)) setOpen(false); };
    document.addEventListener('pointerdown', h);
    return () => document.removeEventListener('pointerdown', h);
  }, [open]);

  if (!supabase)
    return <span class="sync-pill" title="Синхронизация не настроена: добавьте ключи Supabase в файл .env">● Только на этом устройстве</span>;

  const u = user.value;
  if (!u)
    return (
      <button class="btn-google" onClick={signIn} title="Войти, чтобы синхронизировать записи между устройствами">
        <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
        Войти через Google
      </button>
    );

  const st = syncStatus.value;
  const meta = u.user_metadata || {};
  const name = meta.full_name || meta.name || u.email;
  return (
    <div class="account" ref={ref}>
      <button class="avatar-btn" onClick={() => setOpen(!open)} aria-expanded={open} title={STATUS[st]}>
        {meta.avatar_url ? <img src={meta.avatar_url} alt="" referrerpolicy="no-referrer" /> : <span class="initial">{(name || '?')[0].toUpperCase()}</span>}
        <i class={'sdot s-' + st} />
      </button>
      {open && (
        <div class="menu">
          <div class="who"><b>{name}</b><small>{u.email}</small></div>
          <div class={'st s-' + st}><i class={'sdot s-' + st} />{STATUS[st]}</div>
          {st === 'error' && syncError.value && <div class="err">{syncError.value}</div>}
          <button onClick={() => syncNow()}>Синхронизировать сейчас</button>
          <button onClick={() => { setOpen(false); signOut(); }}>Выйти</button>
        </div>
      )}
    </div>
  );
}

export function Header() {
  const v = view.value;
  const d = cursor.value;
  const now = clock.value;
  const isCurrent = periodKey(v, d) === periodKey(v, now);
  return (
    <header class="top">
      <div class="row1">
        <div class="brand">
          <h1>Ежедневник</h1>
          <div class="yearsw" aria-label="Год">
            <button class="icon sm" onClick={() => stepYear(-1)} aria-label="Предыдущий год">‹</button>
            <span>{d.getFullYear()}</span>
            <button class="icon sm" onClick={() => stepYear(1)} aria-label="Следующий год">›</button>
          </div>
        </div>
        <div class="tools">
          <button class="add-btn" onClick={() => { quickOpen.value = true; }} title="Быстрое добавление (N)">
            <span aria-hidden="true">+</span><em>Добавить</em>
          </button>
          <button class="icon search-btn" onClick={() => { searchOpen.value = true; }} title="Поиск (Ctrl+K)" aria-label="Поиск">
            <SearchIcon />
          </button>
          <Settings />
          <Account />
        </div>
      </div>

      <div class="row2">
        <nav class="tabs" role="tablist" aria-label="Вид">
          {VIEWS.map(([id, label]) => (
            <button key={id} role="tab" aria-selected={v === id} class={cls('tab', v === id && 'active')}
              onClick={() => { view.value = id; }}>{label}</button>
          ))}
        </nav>
        <div class="pnav">
          <button class="icon" onClick={() => step(-1)} aria-label="Назад" title="Назад (←)">‹</button>
          <button class={cls('today-btn', isCurrent && 'is-current')} onClick={goToday} title="Сегодня (T)">Сегодня</button>
          <button class="icon" onClick={() => step(1)} aria-label="Вперёд" title="Вперёд (→)">›</button>
        </div>
      </div>

      <div class="ptitle">
        <h2>{periodTitle(v, d)}</h2>
        <span class="psub">
          {periodSubtitle(v, d)}
          {v === 'day' && sameDay(d, now) && <em class="today-tag">сегодня</em>}
          {v === 'week' && sameDay(startOfWeek(d), startOfWeek(now)) && <em class="today-tag">текущая</em>}
        </span>
      </div>
    </header>
  );
}
