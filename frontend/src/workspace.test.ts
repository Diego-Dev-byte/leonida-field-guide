import { describe, expect, it } from 'vitest';
import { backupText, filterEntries, initialPreferences, MAX_BACKUP_BYTES, mergePreferences, moveItem, normalize, parseBackup, sanitizePreferences } from './catalog';
import { parseRoute } from './routing';
import { suggestItinerary } from './data/fieldwork';
import type { Entry, Note } from './types';
import entriesJson from '../public/catalog.json';
import quizJson from '../public/quiz.json';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const prefs = () => sanitizePreferences({ favorites: ['lucia'], visited: ['vice-city'], checklist: ['0'], spoilers: false });
const note = (body = 'Uma descoberta', updatedAt = '2026-11-21T10:00:00.000Z'): Note => ({
  id: 'note-example', title: 'Primeira impressão', body, regionId: 'vice-city', entryId: '', spoiler: false,
  createdAt: '2026-11-21T09:00:00.000Z', updatedAt,
});
describe('Migração e integridade do caderno', () => {
  it('preserva dados da v1 e acrescenta padrões da v2', () => {
    const migrated = prefs(); expect(migrated.favorites).toEqual(['lucia']); expect(migrated.checklist).toEqual(['0']);
    expect(migrated.notes).toEqual([]); expect(migrated.itinerary).toEqual([]); expect(migrated.spoilers).toBe(false);
  });
  it('ignora estado local corrompido sem quebrar a aplicação', () => {
    expect(sanitizePreferences(null)).toEqual(initialPreferences);
    const result = sanitizePreferences({ favorites: ['lucia', 'lucia', 99, '__proto__'], spoilers: 'true', notes: [null, { id: '<script>' }] });
    expect(result.favorites).toEqual(['lucia']); expect(result.spoilers).toBe(false); expect(result.notes).toEqual([]);
  });
  it('faz ida e volta de uma cópia com notas e roteiro', () => {
    const original = { ...prefs(), notes: [note()], itinerary: ['grassrivers', 'vice-city'], planName: 'Meu roteiro' };
    expect(parseBackup(backupText(original))).toEqual(original);
  });
  it('rejeita JSON, aplicativo e versão incompatíveis', () => {
    expect(() => parseBackup('não é JSON')).toThrow('JSON válido');
    expect(() => parseBackup('{}')).toThrow('versão 2');
    expect(() => parseBackup(JSON.stringify({ application: 'outro', version: 2, preferences: prefs() }))).toThrow();
  });
  it('rejeita notas grandes e cópias acima do limite', () => {
    expect(() => parseBackup(backupText({ ...prefs(), notes: [note('x'.repeat(8001))] }))).toThrow('notas inválidas');
    expect(() => parseBackup(' '.repeat(MAX_BACKUP_BYTES + 1))).toThrow('8 MB');
    expect(() => parseBackup('ç'.repeat(MAX_BACKUP_BYTES / 2 + 1))).toThrow('8 MB');
  });
  it('reimporta uma cópia do caderno cheio sem exceder o limite de transferência', () => {
    const full = { ...prefs(), notes: Array.from({ length: 200 }, (_, i) => ({ ...note('ç'.repeat(8000)), id: `note-${i}` })) };
    const exported = backupText(full);
    expect(new TextEncoder().encode(exported).byteLength).toBeGreaterThan(1_000_000);
    expect(parseBackup(exported).notes).toHaveLength(200);
  });
  it('rejeita resultados impossíveis e notas duplicadas', () => {
    expect(() => parseBackup(backupText({ ...prefs(), notes: [note(), note()] }))).toThrow('repetidos');
    expect(() => parseBackup(backupText({ ...prefs(), quizHistory: [{ id: 'quiz-1', topic: 'todos', total: 4, score: 5, date: '2026-11-21' }] }))).toThrow('quiz inválidos');
  });
  it('mescla favoritos e notas sem desligar proteção ou trocar roteiro atual', () => {
    const current = { ...prefs(), notes: [note('antiga')], itinerary: ['vice-city'], planName: 'Atual' };
    const incoming = { ...prefs(), spoilers: true, favorites: ['jason'], itinerary: ['grassrivers'], planName: 'Importado', notes: [note('nova', '2026-11-22T10:00:00Z')] };
    const merged = mergePreferences(current, incoming);
    expect(merged.favorites).toEqual(['lucia', 'jason']); expect(merged.notes[0].body).toBe('nova');
    expect(merged.spoilers).toBe(false); expect(merged.itinerary).toEqual(['vice-city']); expect(merged.planName).toBe('Atual');
    expect(current.notes[0].body).toBe('antiga');
  });
  it('não troca uma nota recente por uma cópia antiga', () => {
    const current = { ...prefs(), notes: [note('mais recente')] };
    const incoming = { ...prefs(), notes: [note('antiga', '2026-11-20T10:00:00Z')] };
    expect(mergePreferences(current, incoming).notes[0].body).toBe('mais recente');
  });
  it('não descarta notas silenciosamente ao exceder 200 na mesclagem', () => {
    const current = { ...prefs(), notes: Array.from({ length: 200 }, (_, i) => ({ ...note(), id: `note-${i}` })) };
    expect(() => mergePreferences(current, { ...prefs(), notes: [note()] })).toThrow('200 notas');
  });
});
describe('Planejamento e consulta', () => {
  it('reordena sem alterar a lista original e respeita os limites', () => {
    const ids = ['vice-city', 'grassrivers', 'ambrosia'];
    expect(moveItem(ids, 'grassrivers', -1)).toEqual(['grassrivers', 'vice-city', 'ambrosia']);
    expect(moveItem(ids, 'vice-city', -1)).toBe(ids); expect(moveItem(ids, 'ambrosia', 1)).toBe(ids);
    expect(ids[0]).toBe('vice-city');
  });
  it('gera listas distintas de uma, duas ou três intenções', () => {
    expect(suggestItinerary('natureza', 30, [], false)).toHaveLength(1);
    expect(suggestItinerary('natureza', 60, [], false)).toHaveLength(2);
    const ids = suggestItinerary('contrastes', 90, [], true); expect(ids).toHaveLength(3); expect(new Set(ids).size).toBe(3);
  });
  it('prioriza regiões ainda não visitadas quando solicitado', () => {
    expect(suggestItinerary('urbano', 30, ['vice-city', 'port-gellhorn', 'ambrosia'], true)[0]).not.toBe('vice-city');
  });
  it('encontra termos em tags e seções mesmo em ordem diferente', () => {
    const data = [{ id: 'x', title: 'Câmera', subtitle: '', description: '', paragraphs: [], spoiler: false, category: 'DICAS', tags: ['conforto'], sections: [{ title: 'Método', paragraphs: ['movimento curto'], bullets: [] }] }] as unknown as Entry[];
    expect(filterEntries(data, 'curto CONFORTO', 'TODOS', false)).toHaveLength(1);
    expect(normalize('Dre’Quan')).toBe('drequan');
  });
  it('mantém compatibilidade com endereços antigos e ignora rotas inválidas', () => {
    expect(parseRoute('#/saved')).toEqual({ page: 'notebook', section: 'favorites', entryId: '' });
    expect(parseRoute('#/entry/texto-legendas').entryId).toBe('texto-legendas');
    expect(parseRoute('#/tools/quiz').section).toBe('quiz'); expect(parseRoute('#/entry/<script>').page).toBe('home');
  });
});
describe('Contrato dos snapshots gerados pelo Java', () => {
  const entries = entriesJson as Entry[]; const ids = new Set(entries.map(e => e.id));
  it('contém 37 verbetes distintos, 18 artigos e oito perfis', () => {
    expect(entries).toHaveLength(37); expect(ids.size).toBe(37);
    expect(entries.filter(e => e.sections?.length)).toHaveLength(18);
    expect(entries.filter(e => e.category === 'PERSONAGENS')).toHaveLength(8);
  });
  it('mantém imagens locais e links relacionados válidos', () => {
    for (const entry of entries) {
      expect(existsSync(fileURLToPath(new URL(`../public/images/${entry.image}`, import.meta.url)))).toBe(true);
      for (const id of entry.relatedIds || []) expect(ids.has(id)).toBe(true);
    }
  });
  it('mantém 12 perguntas com alternativas válidas e leitura relacionada', () => {
    expect(quizJson).toHaveLength(12); expect(new Set(quizJson.map(q => q.id)).size).toBe(12);
    for (const q of quizJson) { expect(q.correctIndex).toBeGreaterThanOrEqual(0); expect(q.correctIndex).toBeLessThan(q.options.length); expect(ids.has(q.entryId)).toBe(true); }
  });
});
