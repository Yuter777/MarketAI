import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { applyMove, legalMoves } from './engine/game';
import './index.css';
import { useOnline } from './online/store';
import { useGame } from './store/gameStore';

// Test hook for the automated browser run (`?e2e`); harmless in a single-player offline game.
if (new URLSearchParams(location.search).has('e2e')) {
  (window as unknown as Record<string, unknown>).__bk = { useGame, useOnline, legalMoves, applyMove };
}

// the app's look (the web site shares the stylesheet but not this class)
document.body.classList.add('app-v2');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
