import { render } from 'preact';
import '@fontsource/caveat/700.css';
import '@fontsource/lora/400.css';
import '@fontsource/lora/500.css';
import '@fontsource/lora/600.css';
import './styles.css';
import { App } from './app';
import { initSync } from './lib/sync';
import { initReminders } from './lib/remind';

render(<App />, document.getElementById('app'));
initSync();
initReminders();
