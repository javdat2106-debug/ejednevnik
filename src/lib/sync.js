import { createClient } from '@supabase/supabase-js';
import { signal } from '@preact/signals';
import { getDirty, markClean, mergeRemote, clearLocal, setOnLocalChange } from './store';

const URL_ = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = URL_ && KEY
  ? createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' } })
  : null;

export const user = signal(null);
/** disabled | idle | syncing | synced | offline | error */
export const syncStatus = signal(supabase ? 'idle' : 'disabled');
export const syncError = signal('');

const LS_OWNER = 'ejednevnik:owner';
const LS_CURSOR = 'ejednevnik:pulled';
const CHUNK = 500;

let channel = null;
let timer = null;
let running = false;
let again = false;

const readCursor = (uid) => {
  try {
    const c = JSON.parse(localStorage.getItem(LS_CURSOR));
    return c && c.uid === uid ? c.at : null;
  } catch { return null; }
};
const writeCursor = (uid, at) => localStorage.setItem(LS_CURSOR, JSON.stringify({ uid, at }));

const toRow = (e, uid) => ({
  id: e.id, user_id: uid, kind: e.kind, ptype: e.ptype, pkey: e.pkey, hour: e.hour, text: e.text,
  done: e.done, color: e.color, pos: e.pos, deleted: e.deleted, updated_at: e.updated_at,
});

export function scheduleSync(delay = 1200) {
  clearTimeout(timer);
  timer = setTimeout(syncNow, delay);
}

export async function syncNow() {
  if (!supabase || !user.value) return;
  if (!navigator.onLine) { syncStatus.value = 'offline'; return; }
  if (running) { again = true; return; }
  running = true;
  syncStatus.value = 'syncing';
  const uid = user.value.id;
  try {
    // 1. отправляем локальные изменения
    const dirty = getDirty();
    for (let i = 0; i < dirty.length; i += CHUNK) {
      const chunk = dirty.slice(i, i + CHUNK);
      const { error } = await supabase.from('entries').upsert(chunk.map((e) => toRow(e, uid)), { onConflict: 'id' });
      if (error) throw error;
      markClean(chunk);
    }
    // 2. забираем изменения с сервера (с других устройств)
    let cur = readCursor(uid);
    for (;;) {
      let q = supabase.from('entries').select('*').order('server_updated_at', { ascending: true }).limit(1000);
      if (cur) q = q.gt('server_updated_at', cur);
      const { data, error } = await q;
      if (error) throw error;
      if (!data.length) break;
      mergeRemote(data);
      cur = data[data.length - 1].server_updated_at;
      writeCursor(uid, cur);
      if (data.length < 1000) break;
    }
    syncStatus.value = 'synced';
    syncError.value = '';
  } catch (err) {
    console.error('Ошибка синхронизации', err);
    syncStatus.value = navigator.onLine ? 'error' : 'offline';
    syncError.value = err?.message || String(err);
  } finally {
    running = false;
    if (again) { again = false; scheduleSync(300); }
  }
}

function handleUser(u) {
  if ((user.value?.id ?? null) === (u?.id ?? null)) { user.value = u; return; }
  user.value = u;
  if (channel) { supabase.removeChannel(channel); channel = null; }
  if (!u) { syncStatus.value = 'idle'; return; }

  // Если на устройстве лежат данные другого аккаунта — не смешиваем их
  const owner = localStorage.getItem(LS_OWNER);
  if (owner && owner !== u.id) { clearLocal(); localStorage.removeItem(LS_CURSOR); }
  localStorage.setItem(LS_OWNER, u.id);

  channel = supabase
    .channel(`entries-${u.id}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'entries', filter: `user_id=eq.${u.id}` },
      (p) => { if (p.new?.id) mergeRemote([p.new]); })
    .subscribe();

  // вызов вне колбэка onAuthStateChange (рекомендация supabase-js)
  setTimeout(syncNow, 0);
}

export async function initSync() {
  setOnLocalChange(() => scheduleSync());
  if (!supabase) return;
  supabase.auth.onAuthStateChange((_event, session) => handleUser(session?.user ?? null));
  const { data } = await supabase.auth.getSession();
  handleUser(data.session?.user ?? null);

  window.addEventListener('online', () => syncNow());
  window.addEventListener('offline', () => { syncStatus.value = 'offline'; });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow(); });
  setInterval(syncNow, 60_000);
}

export async function signIn() {
  if (!supabase) return;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin + window.location.pathname },
  });
  if (error) { syncStatus.value = 'error'; syncError.value = error.message; }
}

export async function signOut() {
  if (!supabase) return;
  await syncNow();
  if (getDirty().length && !confirm('Часть записей ещё не отправлена на сервер и будет удалена с этого устройства. Всё равно выйти?')) return;
  await supabase.auth.signOut();
  clearLocal();
  localStorage.removeItem(LS_OWNER);
  localStorage.removeItem(LS_CURSOR);
}
