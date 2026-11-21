import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { Dispatch, SetStateAction, ReactNode } from 'react';
import type { CatalogStatus, Entry, Preferences } from '../types';
import { readPreferences, STORAGE_KEY, toggleItem } from '../catalog';
import { localizeEntry, useLanguage } from '../i18n/locale';

type State = {
  entries: Entry[]; status: CatalogStatus; prefs: Preferences; setPrefs: Dispatch<SetStateAction<Preferences>>;
  notify: (message: string) => void; toast: string; retry: () => void; favorite: (id: string) => void;
};
const Context = createContext<State | null>(null);
export function isEntryArray(value: unknown): value is Entry[] {
  return Array.isArray(value) && value.length > 0 && value.every(e => e && typeof e.id === 'string' && typeof e.title === 'string'
    && typeof e.description === 'string' && typeof e.subtitle === 'string' && typeof e.image === 'string'
    && ['LUGARES', 'PERSONAGENS', 'DICAS', 'CURIOSIDADES'].includes(e.category) && typeof e.spoiler === 'boolean'
    && typeof e.source === 'string' && Array.isArray(e.paragraphs) && e.paragraphs.every((p: unknown) => typeof p === 'string'));
}
export function LeonidaProvider({ children }: { children: ReactNode }) {
  const language = useLanguage();
  const [prefs, setPrefs] = useState<Preferences>(readPreferences);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [status, setStatus] = useState<CatalogStatus>('loading');
  const [attempt, setAttempt] = useState(0);
  const [toast, notify] = useState('');
  useEffect(() => {
    const controller = new AbortController(); let disposed = false;
    setStatus('loading');
    (async () => {
      try {
        const response = await fetch(`/api/entries?spoilers=${prefs.spoilers}`, { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(4500)]) });
        if (!response.ok || response.headers.get('X-Leonida-Version') !== '2' || !response.headers.get('content-type')?.includes('application/json')) throw new Error();
        const data: unknown = await response.json();
        if (!isEntryArray(data)) throw new Error();
        if (!disposed) { setEntries(data); setStatus('online'); }
      } catch {
        if (disposed) return;
        try {
          const response = await fetch('/catalog.json', { signal: controller.signal });
          if (!response.ok) throw new Error();
          const data: unknown = await response.json();
          if (!isEntryArray(data)) throw new Error();
          if (!disposed) { setEntries(data); setStatus('offline'); }
        } catch { if (!disposed) setStatus('error'); }
      }
    })();
    return () => { disposed = true; controller.abort(); };
  }, [prefs.spoilers, attempt]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs)); }
    catch { notify('Não foi possível gravar no navegador. Exporte uma cópia do caderno antes de sair.'); }
  }, [prefs]);
  useEffect(() => {
    const handler = (event: StorageEvent) => { if (event.key === STORAGE_KEY) setPrefs(readPreferences()); };
    window.addEventListener('storage', handler); return () => window.removeEventListener('storage', handler);
  }, []);
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => notify(''), 5000); return () => clearTimeout(timer); }, [toast]);
  const favorite = (id: string) => {
    setPrefs(p => ({ ...p, favorites: toggleItem(p.favorites, id) }));
    notify(prefs.favorites.includes(id) ? 'Verbete removido dos favoritos.' : 'Verbete salvo no seu caderno.');
  };
  const localized = useMemo(() => entries.filter(e => prefs.spoilers || !e.spoiler).map(e => localizeEntry(e, language)), [entries, prefs.spoilers, language]);
  return <Context.Provider value={{ entries: localized, status, prefs, setPrefs, notify, toast, retry: () => setAttempt(a => a + 1), favorite }}>{children}</Context.Provider>;
}
export function useLeonida() { const value = useContext(Context); if (!value) throw new Error('LeonidaProvider ausente'); return value; }
