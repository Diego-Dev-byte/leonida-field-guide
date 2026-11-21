import { t } from '../i18n/locale';
import { Bookmark, BookOpen, Check, Copy, ExternalLink, MapPin, NotebookPen, Type } from 'lucide-react';
import { useState } from 'react';
import { useLeonida } from '../state/LeonidaContext';
import { go } from '../routing';
import { toggleItem } from '../catalog';
import { Card, Empty } from '../components/shared';
import type { Note } from '../types';

export default function Reader({ id }: { id: string }) {
  const { entries, prefs, setPrefs, favorite, notify } = useLeonida();
  const [showUrl, setShowUrl] = useState(false);
  const entry = entries.find(e => e.id === id);
  if (!entry) return <div className="workspace-page"><Empty title="Este verbete não está disponível." description="O endereço pode estar incorreto, ou o verbete está oculto pela sua proteção de spoilers." action="Voltar para a wiki" onAction={() => go('wiki')}/></div>;
  const related = entries.filter(e => e.id !== id && (entry.relatedIds?.includes(e.id) || (!entry.relatedIds?.length && e.category === entry.category))).slice(0, 3);
  const noteId = `entry-${id}`;
  const note = prefs.notes.find(n => n.id === noteId);
  function saveNote(body: string) {
    if (!note && prefs.notes.length >= 200) { notify('Limite de 200 notas atingido. Exporte uma cópia e revise seu caderno.'); return; }
    const now = new Date().toISOString();
    setPrefs(p => {
      const previous = p.notes.find(n => n.id === noteId);
      const updated: Note = { id: noteId, title: t(`Sobre ${entry!.title}`), body, entryId: id,
        regionId: entry!.category === 'LUGARES' ? id : '', spoiler: entry!.spoiler || previous?.spoiler === true,
        createdAt: previous?.createdAt || now, updatedAt: now };
      return { ...p, notes: [...p.notes.filter(n => n.id !== noteId), updated] };
    });
  }
  async function share() {
    try { await navigator.clipboard.writeText(window.location.href); notify('Endereço do verbete copiado.'); }
    catch { setShowUrl(true); }
  }
  return <article className={`reader-page ${prefs.largeText ? 'large-reading' : ''}`}>
    <nav className="breadcrumbs" aria-label="Caminho de navegação"><button onClick={() => go('wiki')}>Wiki</button><span>/</span><span>{entry.title}</span></nav>
    <div className="reader-hero" style={{ backgroundImage: `url(/images/${entry.image})` }}><span>{entry.badge}</span><small>Arte oficial de GTA VI · uso ilustrativo</small></div>
    <div className="reader-layout"><aside className="reader-sidebar"><p className="overline">NESTA LEITURA</p><button onClick={() => document.getElementById('article-start')?.scrollIntoView({ behavior: 'smooth' })}>Introdução</button>{entry.sections?.map((s, i) => <button key={s.title} onClick={() => { const title = document.getElementById(`section-${i}`); title?.focus({ preventScroll: true }); title?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>{s.title}</button>)}<button onClick={() => document.getElementById('reader-note')?.focus()}>Minha anotação</button><div className="reader-source-kind"><BookOpen size={19}/><p>{entry.category === 'DICAS' && entry.editorial !== false ? 'Método editorial. As propostas não são missões oficiais do jogo.' : 'Contexto ou instrução com referência oficial ao final.'}</p></div></aside>
      <div className="reader-content" id="article-start"><p className="overline">{entry.subtitle}</p><h1 data-page-title tabIndex={-1}>{entry.title}</h1><p className="reader-deck">{entry.description}</p><div className="reader-metadata"><span>Revisão: 21 nov. 2026</span>{entry.readingMinutes && <span>Leitura estimada: {entry.readingMinutes} min</span>}{entry.spoiler && <span className="warning-label">Contexto da história</span>}</div>
        <div className="reader-actions"><button className="button outline" onClick={() => favorite(id)} aria-pressed={prefs.favorites.includes(id)}><Bookmark size={16} fill={prefs.favorites.includes(id) ? 'currentColor' : 'none'}/>{prefs.favorites.includes(id) ? 'Salvo' : 'Salvar'}</button><button className={`button outline ${prefs.read.includes(id) ? 'is-done' : ''}`} aria-pressed={prefs.read.includes(id)} onClick={() => setPrefs(p => ({ ...p, read: toggleItem(p.read, id) }))}><Check size={16}/>{prefs.read.includes(id) ? 'Lido · desfazer' : 'Marcar como lido'}</button><button className="icon-button" onClick={() => setPrefs(p => ({ ...p, largeText: !p.largeText }))} aria-label="Ampliar texto de leitura" aria-pressed={prefs.largeText}><Type size={19}/></button><button className="icon-button" onClick={share} aria-label="Copiar endereço do verbete"><Copy size={18}/></button></div>
        {showUrl && <label className="field-label">Copie o endereço<input readOnly value={window.location.href} onFocus={e => e.target.select()}/></label>}
        <div className="prose">{entry.paragraphs.map(p => <p key={p}>{p}</p>)}{entry.sections?.map((s, i) => <section key={s.title}><h2 id={`section-${i}`} tabIndex={-1}>{s.title}</h2>{s.paragraphs.map(p => <p key={p}>{p}</p>)}{s.bullets.length > 0 && <ul>{s.bullets.map(b => <li key={b}>{b}</li>)}</ul>}</section>)}</div>
        {entry.tags?.length ? <div className="tag-list" aria-label="Assuntos do artigo">{entry.tags.map(tag => <span key={tag}>{tag}</span>)}</div> : null}
        {entry.category === 'LUGARES' && <button className="button lime" onClick={() => { setPrefs(p => ({ ...p, itinerary: p.itinerary.includes(id) ? p.itinerary : [...p.itinerary, id].slice(0, 6) })); notify('Região no roteiro. Ajuste a ordem no planejador.'); }}><MapPin size={17}/>Adicionar ao meu roteiro</button>}
        <section className="reader-notes"><div><NotebookPen size={20}/><h2>O que você quer guardar?</h2></div><p>Sua nota é privada neste navegador e aparece no caderno. Evite dados de conta ou códigos de ativação.</p><label className="field-label" htmlFor="reader-note">Anotação sobre este verbete</label><textarea id="reader-note" value={note?.body || ''} maxLength={8000} rows={5} onChange={e => saveNote(e.target.value)} placeholder="Uma descoberta, uma dúvida ou algo para retomar…"/><div className="note-save-status"><span>{note ? 'Registrada neste navegador' : 'A nota será registrada enquanto você escreve'}</span><button className="text-button" onClick={() => go('notebook/notes')}>Abrir meu caderno</button></div></section>
        <div className="source-box"><p className="overline">FONTE E CONTEXTO</p><a href={entry.source} target="_blank" rel="noreferrer">{entry.sourceLabel}<ExternalLink size={16}/></a><p>Referência consultada em 21/11/2026. Recomendações de observação e planejamento são propostas editoriais. Fontes externas podem trazer mais contexto da história.</p></div>
      </div></div>
    {related.length > 0 && <section className="related-section"><div className="section-heading"><div><p className="overline">PUXE OUTRO FIO</p><h2>Continue a descoberta</h2></div></div><div className="cards-grid">{related.map(e => <Card key={e.id} entry={e}/>)}</div></section>}
  </article>;
}
