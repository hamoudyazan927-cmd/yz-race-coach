import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { StoreProvider } from './state/store';
import { isNative } from './platform/native';
import './index.css';

createRoot(document.getElementById('root') as HTMLElement).render(<StrictMode><StoreProvider><App /></StoreProvider></StrictMode>);

// The native app ships its files inside the bundle, so only the web version needs a service worker.
if (!isNative && import.meta.env.PROD) void import('virtual:pwa-register').then(({ registerSW }) => {
  const update = registerSW({ immediate: true, onNeedRefresh: () => window.dispatchEvent(new CustomEvent('app-update', { detail: () => update(true) })) });
});
