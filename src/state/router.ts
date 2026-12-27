import { useSyncExternalStore } from 'react';
const read = () => window.location.hash.replace(/^#\/?/, '');
const sub = (f: () => void) => { window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); };
export const useRoute = () => useSyncExternalStore(sub, read).split('/');
export const go = (path: string, replace = false) => {
  if (replace) { history.replaceState(null, '', '#/' + path); window.dispatchEvent(new HashChangeEvent('hashchange')); }
  else window.location.hash = '#/' + path;
};
