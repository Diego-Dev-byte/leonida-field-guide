import { describe, expect, it } from 'vitest';
import { filterEntries, normalize, toggleItem } from './catalog';
import type { Entry } from './types';
const entries = [
  { id: 'lucia', title: 'Lucia', subtitle: 'Protagonista', description: 'Uma história', category: 'PERSONAGENS', spoiler: false },
  { id: 'brian', title: 'Brian', subtitle: 'Contexto', description: 'Spoiler', category: 'PERSONAGENS', spoiler: true },
  { id: 'vice', title: 'Vice City', subtitle: 'Região', description: 'Cidade', category: 'LUGARES', spoiler: false },
] as Entry[];
describe('Consulta do catálogo', () => {
  it('normaliza acentos, caixa e espaços', () => expect(normalize('  REGIÃO  ')).toBe('regiao'));
  it('protege spoilers por padrão', () => expect(filterEntries(entries, '', 'TODOS', false).map(e => e.id)).toEqual(['lucia', 'vice']));
  it('aplica busca e categoria juntas', () => expect(filterEntries(entries, 'REGIAO', 'LUGARES', false).map(e => e.id)).toEqual(['vice']));
  it('não revela spoilers pela busca', () => expect(filterEntries(entries, 'Brian', 'TODOS', false)).toEqual([]));
  it('revela apenas após consentimento explícito', () => expect(filterEntries(entries, 'Brian', 'TODOS', true)).toHaveLength(1));
  it('retorna vazio para busca ausente', () => expect(filterEntries(entries, 'inexistente', 'TODOS', true)).toEqual([]));
});
describe('Coleções locais', () => {
  it('adiciona sem alterar a lista original', () => { const saved = ['lucia']; expect(toggleItem(saved, 'vice')).toEqual(['lucia', 'vice']); expect(saved).toEqual(['lucia']); });
  it('remove item já salvo', () => expect(toggleItem(['lucia', 'vice'], 'lucia')).toEqual(['vice']));
});
