import { useEffect, useRef, useState } from 'react';
import { getLocale } from '../i18n/locale';
import { Search, X } from 'lucide-react';
import { useLeonida } from '../state/LeonidaContext';
import { filterEntries, normalize } from '../catalog';
import { Card, categories, Empty, PageIntro, Select } from '../components/shared';

export default function Library({ section = '', favoritesOnly = false }: { section?: string; favoritesOnly?: boolean }) {
  const { entries, prefs } = useLeonida();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(categories.some(c => c.id === section) ? section : 'TODOS');
  const [mode, setMode] = useState('all'); const [sort, setSort] = useState('relevance'); const [limit, setLimit] = useState(9);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { setCategory(categories.some(c => c.id === section) ? section : 'TODOS'); }, [section]);
  useEffect(() => { setLimit(9); }, [query, category, mode, sort]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); ref.current?.focus(); } };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, []);
  const filtered = filterEntries(entries, query, category, prefs.spoilers).filter(e => (!favoritesOnly || prefs.favorites.includes(e.id))
    && (mode !== 'unread' || !prefs.read.includes(e.id)) && (mode !== 'official' || e.category !== 'DICAS' || e.editorial === false)
    && (mode !== 'editorial' || (e.category === 'DICAS' && e.editorial !== false)));
  const listed = filtered.slice().sort((a, b) => sort === 'az' ? a.title.localeCompare(b.title, getLocale()) : sort === 'short' ? (a.readingMinutes || 1) - (b.readingMinutes || 1) : query ? Number(normalize(b.title).includes(normalize(query))) - Number(normalize(a.title).includes(normalize(query))) : 0);
  const clear = () => { setQuery(''); setCategory('TODOS'); setMode('all'); };
  return <section className={favoritesOnly ? 'notebook-library' : 'workspace-page'}>
    {!favoritesOnly && <PageIntro eyebrow="CONHECIMENTO QUE VIRA EXPLORAÇÃO" title="A biblioteca de Leonida" description="Pesquise também dentro dos artigos. Encontre configurações, contexto e métodos para colocar em prática."/>}
    <div className="search-row"><label className="search-box"><Search size={20}/><input id="library-search" ref={ref} value={query} onChange={e => setQuery(e.target.value)} placeholder="Ex.: legendas, câmera, sessão curta…" aria-label="Buscar na biblioteca"/><kbd>Ctrl K</kbd>{query && <button className="icon-button" onClick={() => setQuery('')} aria-label="Limpar busca"><X size={17}/></button>}</label><Select label="Ordenação" value={sort} onChange={setSort} options={[{ value: 'relevance', label: 'Relevância' }, { value: 'az', label: 'De A a Z' }, { value: 'short', label: 'Leitura mais curta' }]}/></div>
    <div className="filter-row" aria-label="Categorias">{categories.map(c => <button key={c.id} className={`filter ${category === c.id ? 'active' : ''}`} onClick={() => setCategory(c.id)} aria-pressed={category === c.id}>{c.label}</button>)}</div>
    <div className="library-controls"><div className="segmented" aria-label="Tipo de leitura">{[{ id: 'all', label: 'Todas as leituras' }, { id: 'unread', label: 'Ainda não li' }, { id: 'official', label: 'Com fonte oficial' }, { id: 'editorial', label: 'Guias da comunidade' }].map(m => <button key={m.id} aria-pressed={mode === m.id} className={mode === m.id ? 'selected' : ''} onClick={() => setMode(m.id)}>{m.label}</button>)}</div><p className="result-count" role="status">{listed.length} {listed.length === 1 ? 'verbete' : 'verbetes'}{!prefs.spoilers ? ' · sem spoilers sinalizados' : ''}</p></div>
    {listed.length ? <><div className="cards-grid">{listed.slice(0, limit).map(e => <Card key={e.id} entry={e}/>)}</div>{limit < listed.length && <div className="load-more"><p>Mostrando {Math.min(limit, listed.length)} de {listed.length}</p><button className="button outline" onClick={() => setLimit(n => n + 9)}>Carregar mais verbetes</button></div>}</> : <Empty title={favoritesOnly && !query ? 'Sua coleção está esperando uma descoberta.' : 'Nenhum verbete com esses filtros.'} description={favoritesOnly ? 'Salve verbetes pelo marcador. Itens com spoiler continuam ocultos enquanto a proteção estiver ativa.' : 'Tente um termo mais curto, outra categoria ou remova o filtro de leitura.'} action="Limpar filtros" onAction={clear}/>}
  </section>;
}
