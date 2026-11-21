import type { Entry, Preferences, Note, QuizRun } from './types';

// Mesmo identificador da v1: os campos antigos são preservados na migração aditiva.
export const STORAGE_KEY = 'leonida.preferences.v1';
export const MAX_BACKUP_BYTES = 8_000_000;
export const initialPreferences: Preferences = {
  favorites: [], visited: [], checklist: [], spoilers: false, read: [], itinerary: [],
  planName: 'Meu próximo desvio', notes: [], challenges: [], quizHistory: [], largeText: false,
};
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const text = (value: unknown, limit: number) => typeof value === 'string' ? value.slice(0, limit) : '';
const validId = (value: unknown): value is string => typeof value === 'string' && /^[a-zA-Z0-9-]{1,90}$/.test(value);
const ids = (value: unknown) => Array.isArray(value) ? [...new Set(value.filter(validId))].slice(0, 500) : [];
const date = (value: unknown) => typeof value === 'string' && Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : new Date(0).toISOString();

export function sanitizePreferences(raw: unknown): Preferences {
  if (!object(raw)) return { ...initialPreferences };
  const notes: Note[] = Array.isArray(raw.notes) ? raw.notes.filter(object).filter(n => validId(n.id)).slice(0, 200).map(n => ({
    id: n.id as string, title: text(n.title, 160), body: text(n.body, 8000), regionId: validId(n.regionId) ? n.regionId : '',
    entryId: validId(n.entryId) ? n.entryId : '', spoiler: n.spoiler === true, createdAt: date(n.createdAt), updatedAt: date(n.updatedAt),
  })) : [];
  const quizHistory: QuizRun[] = Array.isArray(raw.quizHistory) ? raw.quizHistory.filter(object).filter(q =>
    validId(q.id) && ['todos', 'regioes', 'personagens', 'guias'].includes(String(q.topic)) && Number.isInteger(q.score) && Number.isInteger(q.total)
    && Number(q.total) > 0 && Number(q.total) <= 100 && Number(q.score) >= 0 && Number(q.score) <= Number(q.total)
  ).slice(-30).map(q => ({ id: q.id as string, topic: String(q.topic), score: Number(q.score), total: Number(q.total), date: date(q.date) })) : [];
  return {
    favorites: ids(raw.favorites), visited: ids(raw.visited), checklist: ids(raw.checklist), read: ids(raw.read),
    itinerary: ids(raw.itinerary).slice(0, 6), challenges: ids(raw.challenges), spoilers: raw.spoilers === true,
    largeText: raw.largeText === true, planName: text(raw.planName, 100) || initialPreferences.planName,
    notes: [...new Map(notes.map(n => [n.id, n])).values()], quizHistory,
  };
}
export function readPreferences(): Preferences {
  try { return sanitizePreferences(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')); }
  catch { return { ...initialPreferences }; }
}
export function normalize(value: string) { return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '').toLowerCase().trim(); }
export function entrySearchText(entry: Entry) {
  return [entry.title, entry.subtitle, entry.description, ...(entry.paragraphs || []), ...(entry.tags || []), ...(entry.searchTerms || []),
    ...(entry.sections || []).flatMap(s => [s.title, ...s.paragraphs, ...s.bullets])].join(' ');
}
export function filterEntries(entries: Entry[], query: string, category: string, spoilers: boolean) {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  return entries.filter(e => (spoilers || !e.spoiler) && (category === 'TODOS' || e.category === category)
    && terms.every(term => normalize(entrySearchText(e)).includes(term)));
}
export function toggleItem(items: string[], id: string) { return items.includes(id) ? items.filter(item => item !== id) : [...items, id]; }
export function moveItem(items: string[], id: string, direction: -1 | 1) {
  const from = items.indexOf(id), to = from + direction;
  if (from < 0 || to < 0 || to >= items.length) return items;
  const result = [...items]; [result[from], result[to]] = [result[to], result[from]]; return result;
}
export function backupText(prefs: Preferences) {
  return JSON.stringify({ application: 'leonida-field-guide', version: 2, exportedAt: new Date().toISOString(), preferences: prefs }, null, 2);
}
export function parseBackup(content: string): Preferences {
  if (new TextEncoder().encode(content).byteLength > MAX_BACKUP_BYTES) throw new Error('A cópia excede o limite de 8 MB.');
  let raw: unknown;
  try { raw = JSON.parse(content); } catch { throw new Error('Este arquivo não contém JSON válido.'); }
  if (!object(raw) || raw.application !== 'leonida-field-guide' || raw.version !== 2 || !object(raw.preferences)) throw new Error('Escolha uma cópia do caderno Leonida, versão 2.');
  const p = raw.preferences;
  for (const key of ['favorites', 'visited', 'checklist', 'read', 'itinerary', 'challenges']) {
    const list = p[key];
    if (!Array.isArray(list) || list.some(id => !validId(id)) || list.length > 500) throw new Error(`Campo inválido na cópia: ${key}.`);
  }
  if (!Array.isArray(p.notes) || p.notes.length > 200 || p.notes.some(n => !object(n) || !validId(n.id) || typeof n.title !== 'string' || typeof n.body !== 'string' || n.title.length > 160 || n.body.length > 8000 || typeof n.spoiler !== 'boolean' || typeof n.createdAt !== 'string' || !Number.isFinite(Date.parse(n.createdAt)) || typeof n.updatedAt !== 'string' || !Number.isFinite(Date.parse(n.updatedAt)))) throw new Error('A cópia contém notas inválidas ou grandes demais.');
  if (typeof p.spoilers !== 'boolean' || typeof p.largeText !== 'boolean' || typeof p.planName !== 'string' || !Array.isArray(p.quizHistory)) throw new Error('A cópia está incompleta.');
  if (new Set(p.notes.map(n => (n as Record<string, unknown>).id)).size !== p.notes.length) throw new Error('Há notas com identificadores repetidos na cópia.');
  const cleaned = sanitizePreferences(p);
  if (p.quizHistory.length > 30 || cleaned.quizHistory.length !== p.quizHistory.length) throw new Error('A cópia contém resultados de quiz inválidos.');
  if ((p.itinerary as unknown[]).length > 6) throw new Error('O roteiro deve ter até seis regiões.');
  return cleaned;
}
export function mergePreferences(current: Preferences, incoming: Preferences): Preferences {
  const notes = new Map(current.notes.map(n => [n.id, n]));
  incoming.notes.forEach(note => {
    const existing = notes.get(note.id);
    if (!existing || Date.parse(note.updatedAt) > Date.parse(existing.updatedAt)) notes.set(note.id, note);
  });
  if (notes.size > 200) throw new Error('A mesclagem ultrapassaria 200 notas. Revise o caderno antes de importar.');
  return sanitizePreferences({ ...current,
    favorites: [...current.favorites, ...incoming.favorites], visited: [...current.visited, ...incoming.visited],
    checklist: [...current.checklist, ...incoming.checklist], read: [...current.read, ...incoming.read],
    challenges: [...current.challenges, ...incoming.challenges], notes: [...notes.values()],
    itinerary: current.itinerary.length ? current.itinerary : incoming.itinerary,
    planName: current.itinerary.length ? current.planName : incoming.planName,
    quizHistory: [...new Map([...current.quizHistory, ...incoming.quizHistory].map(q => [q.id, q])).values()],
  });
}
