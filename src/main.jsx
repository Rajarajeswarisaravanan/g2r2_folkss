import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// Recover automatically once if a stale Service Worker serves an outdated chunk
window.addEventListener('vite:preloadError', async (event) => {
  event.preventDefault();
  try {
    if (sessionStorage.getItem('eaglex_sw_recovered')) return;
    sessionStorage.setItem('eaglex_sw_recovered', '1');
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
  } catch {
    // ignore cleanup failures
  }
  window.location.reload();
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        reg.update().catch(() => {});
      })
      .catch(() => {
        // Service worker registration failed or unsupported in current context
      });
  });
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
