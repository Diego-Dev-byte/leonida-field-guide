import { afterEach, describe, expect, it } from 'vitest';
import { getLanguage, getLocale, localizeEntry, localizeProps, setLanguage, t } from './locale';
import english from './en.json';
import entries from '../../public/catalog.json';
import type { Entry } from '../types';
import { renderToStaticMarkup } from 'react-dom/server';
import { jsx } from './jsx-runtime';
import { filterEntries } from '../catalog';

afterEach(() => setLanguage('pt', false));
describe('Português e inglês', () => {
  it('alterna o idioma sem alterar rotas ou os dados do catálogo original', () => {
    const source = entries.find(entry => entry.id === 'camera-conforto') as Entry;
    const original = JSON.stringify(source);
    setLanguage('en', false);
    const translated = localizeEntry(source, 'en');
    expect(getLanguage()).toBe('en'); expect(getLocale()).toBe('en-US');
    expect(translated.id).toBe(source.id); expect(translated.category).toBe(source.category);
    expect(translated.spoiler).toBe(source.spoiler); expect(translated.source).toBe(source.source);
    expect(translated.title).not.toBe(source.title); expect(translated.sections?.length).toBe(source.sections?.length);
    expect(filterEntries([translated], 'camera', 'TODOS', false)).toHaveLength(1);
    expect(filterEntries([translated], source.title, 'TODOS', false)).toHaveLength(1);
    expect(JSON.stringify(source)).toBe(original);
    expect(localizeEntry(source, 'pt')).toBe(source);
  });
  it('traduz navegação, labels e frases com contadores e nomes', () => {
    setLanguage('en', false);
    expect(t('Comunidade')).toBe('Community');
    expect(t('Pergunta 2 de 12')).toBe('Question 2 of 12');
    expect(t('Marcar visita a Vice City')).toBe('Mark a visit to Vice City');
    expect(t('  Meu caderno ')).toBe('  My notebook ');
    expect(t('Nome que não está no dicionário')).toBe('Nome que não está no dicionário');
    expect(t('constructor')).toBe('constructor');
  });
  it('preserva notas, relatos, valores de formulário e manipuladores', () => {
    setLanguage('en', false); const onChange = () => {};
    const form = localizeProps({ placeholder: 'Senha', value: 'Meu caderno', name: 'password', onChange }) as Record<string, unknown>;
    expect(form.placeholder).toBe('Password'); expect(form.value).toBe('Meu caderno'); expect(form.name).toBe('password'); expect(form.onChange).toBe(onChange);
    const post = localizeProps({ 'data-no-translate': true, children: 'Meu caderno' }) as Record<string, unknown>;
    expect(post.children).toBe('Meu caderno'); expect(post.translate).toBe('no');
    const count = localizeProps({ children: ['Pergunta ', 2, ' de ', 12] }) as Record<string, unknown>;
    expect(count.children).toBe('Question 2 of 12');
  });
  it('cobre títulos, descrições, seções e parágrafos dos 37 verbetes', () => {
    const dictionary: Record<string, string> = english;
    for (const entry of entries as Entry[]) {
      for (const value of [entry.title, entry.subtitle, entry.description, ...entry.paragraphs,
        ...(entry.sections || []).flatMap(section => [section.title, ...section.paragraphs, ...section.bullets])]) {
        expect(Object.hasOwn(dictionary, value.replace(/\s+/g, ' ').trim()), value).toBe(true);
      }
    }
  });
  it('mantém todos os marcadores das frases dinâmicas', () => {
    for (const [source, target] of Object.entries(english)) {
      expect((target.match(/\{\d+\}/g) || []).sort(), source).toEqual((source.match(/\{\d+\}/g) || []).sort());
    }
  });
  it('aplica o mesmo idioma no runtime JSX e mantém conteúdo protegido intacto', () => {
    setLanguage('en', false);
    expect(renderToStaticMarkup(jsx('button', { children: 'Comunidade' }))).toBe('<button>Community</button>');
    expect(renderToStaticMarkup(jsx('p', { 'data-no-translate': true, children: 'Meu caderno' }))).toContain('Meu caderno');
    setLanguage('pt', false);
    expect(renderToStaticMarkup(jsx('button', { children: 'Comunidade' }))).toBe('<button>Comunidade</button>');
  });
});
