import { Bookmark, BookOpen, Check, ChevronDown, LoaderCircle, RefreshCw, Search } from 'lucide-react';
import type { Entry } from '../types';
import { useLeonida } from '../state/LeonidaContext';
import { go } from '../routing';

export const categories = [
  { id: 'TODOS', label: 'Tudo em Leonida' }, { id: 'PERSONAGENS', label: 'Personagens' },
  { id: 'LUGARES', label: 'Lugares' }, { id: 'DICAS', label: 'Dicas & guias' }, { id: 'CURIOSIDADES', label: 'Curiosidades' },
];
export function PageIntro({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <div className="page-intro"><p className="overline">{eyebrow}</p><h1 tabIndex={-1} data-page-title>{title}</h1><p>{description}</p></div>;
}
export function Card({ entry }: { entry: Entry }) {
  const { prefs, favorite } = useLeonida();
  return <article className="entry-card"><div className="card-image" style={{ backgroundImage: `url(/images/${entry.image})` }}>
    <span className="card-category">{categories.find(c => c.id === entry.category)?.label}</span>
    <button className={`save-button ${prefs.favorites.includes(entry.id) ? 'is-saved' : ''}`} onClick={() => favorite(entry.id)} aria-label={`${prefs.favorites.includes(entry.id) ? 'Remover' : 'Salvar'} ${entry.title}`} aria-pressed={prefs.favorites.includes(entry.id)}><Bookmark size={18} fill={prefs.favorites.includes(entry.id) ? 'currentColor' : 'none'}/></button>
    {prefs.read.includes(entry.id) && <span className="read-badge"><Check size={13}/> Lido</span>}
  </div><button className="card-body" onClick={() => go(`entry/${entry.id}`)}><span className="card-meta">{entry.spoiler ? 'Contexto da história' : entry.badge}{entry.readingMinutes ? ` · ${entry.readingMinutes} min de leitura` : ''}</span><h3>{entry.title}<BookOpen size={19}/></h3><p>{entry.description}</p></button></article>;
}
export function CatalogNotice() {
  const { status, retry } = useLeonida();
  if (status === 'offline') return <div className="offline-note" role="status"><BookOpen size={17}/><span>Catálogo local em uso. A API está indisponível ou desatualizada; suas anotações continuam funcionando.</span><button onClick={retry}>Reconectar</button></div>;
  if (status === 'error') return <div className="empty-state" role="alert"><BookOpen/><h2>O guia não carregou.</h2><p>Confira a conexão ou tente abrir o catálogo novamente.</p><button className="button lime" onClick={retry}><RefreshCw size={17}/>Tentar novamente</button></div>;
  return null;
}
export function Loading() { return <p className="state-message" role="status"><LoaderCircle className="spin" size={20}/> Abrindo o guia…</p>; }
export function Empty({ title, description, action, onAction }: { title: string; description: string; action?: string; onAction?: () => void }) {
  return <div className="empty-state"><Search/><h3>{title}</h3><p>{description}</p>{action && <button className="button lime" onClick={onAction}>{action}</button>}</div>;
}
export function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return <label className="field-label">{label}<span className="select-wrap"><select value={value} onChange={e => onChange(e.target.value)}>{options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select><ChevronDown size={17}/></span></label>;
}
export function TabBar({ tabs, active, onChange, label }: { tabs: { id: string; label: string }[]; active: string; onChange: (id: string) => void; label: string }) {
  return <nav className="workspace-tabs" aria-label={label}>{tabs.map(t => <button key={t.id} onClick={() => onChange(t.id)} aria-current={active === t.id ? 'page' : undefined} className={active === t.id ? 'selected' : ''}>{t.label}</button>)}</nav>;
}
