import { useEffect } from 'preact/hooks';
import { Header } from './components/Header';
import { Search } from './components/Search';
import { Help, QuickAdd, Toast } from './components/Overlays';
import { DayView } from './views/DayView';
import { WeekView } from './views/WeekView';
import { MonthView } from './views/MonthView';
import { YearView } from './views/YearView';
import { goToday, helpOpen, quickOpen, searchOpen, step, stepYear, view } from './lib/ui';
import { undo } from './lib/store';

const KEY_VIEWS = {
  KeyD: 'day', KeyW: 'week', KeyM: 'month', KeyY: 'year',
  Digit1: 'day', Digit2: 'week', Digit3: 'month', Digit4: 'year',
};

const anyOverlay = () => searchOpen.value || quickOpen.value || helpOpen.value;

export function App() {
  useEffect(() => {
    const h = (e) => {
      const ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && e.code === 'KeyK') { e.preventDefault(); helpOpen.value = quickOpen.value = false; searchOpen.value = true; return; }
      const t = e.target;
      const typing = t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable;
      if (typing || anyOverlay() || e.altKey) return;
      if (ctrl && e.code === 'KeyZ' && !e.shiftKey) { e.preventDefault(); undo(); return; }
      if (ctrl) return;

      if (e.key === '?' || (e.code === 'Slash' && e.shiftKey)) { e.preventDefault(); helpOpen.value = true; }
      else if (e.code === 'Slash') { e.preventDefault(); searchOpen.value = true; }
      else if (e.code === 'KeyN') { e.preventDefault(); quickOpen.value = true; }
      else if (e.key === 'ArrowLeft') e.shiftKey ? stepYear(-1) : step(-1);
      else if (e.key === 'ArrowRight') e.shiftKey ? stepYear(1) : step(1);
      else if (e.code === 'KeyT') goToday();
      else if (KEY_VIEWS[e.code]) view.value = KEY_VIEWS[e.code];
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  const v = view.value;
  return (
    <div class="desk">
      <div class="sheet">
        <Header />
        <main class={'view-' + v}>
          {v === 'day' && <DayView />}
          {v === 'week' && <WeekView />}
          {v === 'month' && <MonthView />}
          {v === 'year' && <YearView />}
        </main>
        <footer class="foot">
          <kbd>N</kbd> добавить · <kbd>D</kbd> <kbd>W</kbd> <kbd>M</kbd> <kbd>Y</kbd> вид · <kbd>←</kbd> <kbd>→</kbd> листать ·
          <kbd>T</kbd> сегодня · <kbd>Ctrl</kbd>+<kbd>K</kbd> поиск · <kbd>Ctrl</kbd>+<kbd>Z</kbd> отменить ·{' '}
          <button class="link-inline" onClick={() => { helpOpen.value = true; }}>все клавиши <kbd>?</kbd></button>
        </footer>
      </div>
      <button class="fab" onClick={() => { quickOpen.value = true; }} aria-label="Быстрое добавление">+</button>
      {searchOpen.value && <Search />}
      {quickOpen.value && <QuickAdd />}
      {helpOpen.value && <Help />}
      <Toast />
    </div>
  );
}
