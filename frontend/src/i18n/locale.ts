import { useSyncExternalStore } from 'react';
import english from './en.json';
import type { Entry } from '../types';

export type Language = 'pt' | 'en';
export const LANGUAGE_KEY = 'leonida.language.v1';
const messages: Record<string, string> = english;
const listeners = new Set<() => void>();
function initialLanguage(): Language {
  if (typeof window === 'undefined') return 'pt';
  try { const saved = localStorage.getItem(LANGUAGE_KEY); if (saved === 'pt' || saved === 'en') return saved; } catch { /* Preferência opcional. */ }
  return navigator.language.toLowerCase().startsWith('en') ? 'en' : 'pt';
}
let language = initialLanguage();
export function getLanguage() { return language; }
export function getLocale() { return language === 'en' ? 'en-US' : 'pt-BR'; }
function applyDocumentLanguage() { if (typeof document !== 'undefined') document.documentElement.lang = language === 'en' ? 'en' : 'pt-BR'; }
applyDocumentLanguage();
export function setLanguage(next: Language, persist = true) {
  if (persist && typeof window !== 'undefined') { try { localStorage.setItem(LANGUAGE_KEY, next); } catch { /* Não impede usar o idioma nesta sessão. */ } }
  if (next === language) return;
  language = next; applyDocumentLanguage(); listeners.forEach(listener => listener());
}
function subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
export function useLanguage() { return useSyncExternalStore(subscribe, getLanguage, () => 'pt' as Language); }
if (typeof window !== 'undefined') window.addEventListener('storage', event => {
  if (event.key === LANGUAGE_KEY && (event.newValue === 'pt' || event.newValue === 'en')) setLanguage(event.newValue, false);
});

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const templates = Object.entries(messages).filter(([key]) => /\{\d+\}/.test(key) && /[A-Za-zÀ-ÿ]/.test(key.replace(/\{\d+\}/g, ''))).map(([key, translated]) => ({
  pattern: new RegExp('^' + key.split(/\{\d+\}/).map(escape).join('(.+?)') + '$'), translated,
}));
/** Só consulta o dicionário local; nenhum texto é enviado para tradução em tempo de uso. */
export function t(value: string, selected: Language = language): string {
  if (selected === 'pt' || !value.trim()) return value;
  const normalized = value.replace(/\s+/g, ' ').trim();
  let result = Object.hasOwn(messages, normalized) ? messages[normalized] : undefined;
  if (!result) {
    for (const template of templates) {
      const match = normalized.match(template.pattern);
      if (match) { result = template.translated.replace(/\{(\d+)\}/g, (_, index: string) => match[Number(index) + 1] ?? ''); break; }
    }
  }
  if (!result) return value;
  return (value.match(/^\s*/)?.[0] || '') + result + (value.match(/\s*$/)?.[0] || '');
}
export function localizeEntry(entry: Entry, selected: Language): Entry {
  if (selected === 'pt') return entry;
  const translate = (value: string) => t(value, selected);
  return { ...entry, title: translate(entry.title), subtitle: translate(entry.subtitle), description: translate(entry.description),
    badge: translate(entry.badge), sourceLabel: translate(entry.sourceLabel), paragraphs: entry.paragraphs.map(translate),
    tags: entry.tags ? [...new Set(entry.tags.map(translate))] : undefined,
    searchTerms: [entry.title, entry.subtitle, entry.description, ...entry.paragraphs, ...(entry.tags || []),
      ...(entry.sections || []).flatMap(section => [section.title, ...section.paragraphs, ...section.bullets])],
    sections: entry.sections?.map(section => ({ title: translate(section.title), paragraphs: section.paragraphs.map(translate), bullets: section.bullets.map(translate) })),
  };
}

/** Localização na criação de JSX, sem mutações no DOM que possam conflitar com o React. */
export function localizeProps(props: unknown): unknown {
  if (!props || typeof props !== 'object') return props;
  const original = props as Record<string, unknown>;
  if (original['data-no-translate']) return { ...original, translate: 'no' };
  const next = { ...original };
  const children = (value: unknown): unknown => {
    if (typeof value === 'string') return t(value);
    if (Array.isArray(value)) {
      if (value.every(child => typeof child === 'string' || typeof child === 'number')) {
        const combined = value.join(''), translated = t(combined);
        if (translated !== combined) return translated;
      }
      return value.map(children);
    }
    return value;
  };
  if ('children' in next) next.children = children(next.children);
  for (const key of ['aria-label', 'placeholder', 'title', 'alt', 'label', 'description', 'eyebrow']) {
    if (typeof next[key] === 'string') next[key] = t(next[key] as string);
  }
  return next;
}
