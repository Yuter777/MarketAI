import { legalMoves } from '@core/engine/game';
import { createPinia } from 'pinia';
import { createApp } from 'vue';
import App from './App.vue';
import { useGame } from './stores/game';
import { useSettings } from './stores/settings';
import './style.css';

const pinia = createPinia();
const app = createApp(App);
app.use(pinia);
app.mount('#app');

// Test hook for the automated browser run (`?e2e`); harmless in a single-player offline game.
if (new URLSearchParams(location.search).has('e2e')) {
  (window as unknown as Record<string, unknown>).__bk = { game: useGame(pinia), settings: useSettings(pinia), legalMoves };
}
