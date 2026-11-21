import { useRef, useState } from 'react';
import { getLocale, t } from '../i18n/locale';
import { Award, BookOpen, Download, EyeOff, FileUp, MapPin, NotebookPen, Plus, Search, Trash2 } from 'lucide-react';
import type { Note, Preferences } from '../types';
import { useLeonida } from '../state/LeonidaContext';
import { backupText, initialPreferences, MAX_BACKUP_BYTES, mergePreferences, normalize, parseBackup } from '../catalog';
import { go } from '../routing';
import { challenges } from '../data/fieldwork';
import { Empty, PageIntro, Select, TabBar } from '../components/shared';
import Library from './Library';

export default function Notebook({ section }: { section: string }) {
  const tabs = [{ id: 'overview', label: 'Meu progresso' }, { id: 'favorites', label: 'Favoritos' }, { id: 'notes', label: 'Anotações' }, { id: 'backup', label: 'Cópias e dados' }];
  const active = tabs.some(t => t.id === section) ? section : 'overview';
  return <section className="workspace-page"><PageIntro eyebrow="VOCÊ NÃO PRECISA LEMBRAR DE TUDO" title="Meu caderno de campo" description="Guarde o que importa para a sua experiência. Seus registros ficam neste navegador e podem ser exportados para uma cópia pessoal."/><TabBar label="Seções do caderno" tabs={tabs} active={active} onChange={id => go(`notebook/${id}`)}/>
    {active === 'overview' && <Overview/>}{active === 'favorites' && <Library favoritesOnly/>}{active === 'notes' && <Notes/>}{active === 'backup' && <Backup/>}
  </section>;
}
function Overview() {
  const { prefs, entries } = useLeonida();
  const read = entries.filter(e => prefs.read.includes(e.id));
  const visited = entries.filter(e => e.category === 'LUGARES' && prefs.visited.includes(e.id));
  const done = challenges.filter(c => prefs.challenges.includes(c.id));
  const recent = prefs.quizHistory.slice(-3).reverse();
  const milestones = [
    { title: 'Leitor atento', description: 'Marque cinco leituras concluídas.', value: read.length, total: 5 },
    { title: 'Olhar para Leonida', description: 'Registre visitas nas seis regiões.', value: visited.length, total: 6 },
    { title: 'Primeiro registro', description: 'Escreva uma nota no caderno.', value: prefs.notes.filter(n => n.body.trim()).length, total: 1 },
    { title: 'Um tema para explorar', description: 'Conclua três desafios editoriais.', value: done.length, total: 3 },
  ];
  return <><div className="stat-grid"><div><BookOpen/><strong>{read.length}<small>/{entries.length}</small></strong><span>leituras marcadas</span></div><div><MapPin/><strong>{visited.length}<small>/6</small></strong><span>regiões visitadas</span></div><div><NotebookPen/><strong>{prefs.notes.length}</strong><span>notas pessoais</span></div><div><Award/><strong>{done.length}<small>/{challenges.length}</small></strong><span>desafios editoriais</span></div></div>
    <p className="helper-text">Estes indicadores descrevem apenas seu uso do site. Não medem o percentual de conclusão de GTA VI. A contagem de leituras respeita os verbetes visíveis com sua proteção atual.</p>
    <div className="notebook-columns"><section className="panel"><p className="overline">CONTINUE DE ONDE PAROU</p><h2>Um próximo passo possível</h2>{prefs.itinerary.length > 0 ? <><h3 className="plan-title" data-no-translate>{prefs.planName}</h3><p>{prefs.itinerary.filter(id => prefs.visited.includes(id)).length} de {prefs.itinerary.length} paradas do roteiro marcadas como visitadas.</p><button className="button lime" onClick={() => go('tools/planner')}>Retomar meu roteiro</button></> : <><p>Escolha um tema e monte uma pequena lista de paradas para sua próxima sessão.</p><button className="button lime" onClick={() => go('tools/planner')}>Criar meu roteiro</button></>}{read.length > 0 && <div className="recent-reading"><h3>Últimas leituras marcadas</h3>{prefs.read.slice().reverse().map(id => entries.find(e => e.id === id)).filter(e => !!e).slice(0, 3).map(e => <button key={e.id} onClick={() => go(`entry/${e.id}`)}><BookOpen size={16}/>{e.title}</button>)}</div>}</section>
      <section className="panel"><p className="overline">PRÁTICA SEM PRESSÃO</p><h2>Seus últimos quizzes</h2>{recent.length ? <ul className="quiz-history">{recent.map(r => <li key={r.id}><span>{r.topic === 'todos' ? 'Todos os temas' : r.topic === 'regioes' ? 'Regiões' : r.topic === 'guias' ? 'Guias' : 'Personagens'}<small>{new Date(r.date).toLocaleDateString(getLocale())}</small></span><strong>{r.score}/{r.total}</strong></li>)}</ul> : <p>O quiz explica cada resposta e indica onde aprofundar. Seu resultado fica aqui para consulta.</p>}<button className="button outline" onClick={() => go('tools/quiz')}>Abrir quiz</button></section></div>
    <section className="milestones"><div className="section-heading"><div><p className="overline">MARCOS DO SEU CADERNO</p><h2>Pequenas descobertas contam.</h2></div></div><div className="milestone-grid">{milestones.map(m => <article key={m.title} className={m.value >= m.total ? 'earned' : ''}><Award size={23}/><h3>{m.title}</h3><p>{m.description}</p><progress max={m.total} value={Math.min(m.total, m.value)}/><span>{Math.min(m.total, m.value)}/{m.total}{m.value >= m.total ? ' · alcançado' : ''}</span></article>)}</div></section>
  </>;
}
function Notes() {
  const { prefs, entries, setPrefs, notify } = useLeonida();
  const [query, setQuery] = useState(''); const [region, setRegion] = useState(''); const [selectedId, select] = useState('');
  const titleRef = useRef<HTMLInputElement>(null);
  const allowed = prefs.notes.filter(n => prefs.spoilers || (!n.spoiler && (!n.entryId || entries.some(e => e.id === n.entryId))));
  const visible = allowed.filter(n => (!region || n.regionId === region) && normalize(`${n.title} ${n.body}`).includes(normalize(query))).slice().sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  const selected = allowed.find(n => n.id === selectedId);
  function create() {
    if (prefs.notes.length >= 200) { notify('O caderno chegou ao limite de 200 notas. Exporte uma cópia e revise seus registros.'); return; }
    const now = new Date().toISOString(), id = `note-${crypto.randomUUID()}`;
    const note: Note = { id, title: t('Nova descoberta'), body: '', regionId: '', entryId: '', spoiler: false, createdAt: now, updatedAt: now };
    setPrefs(p => ({ ...p, notes: [...p.notes, note] })); select(id); setQuery(''); setRegion('');
    requestAnimationFrame(() => titleRef.current?.focus());
  }
  function update(patch: Partial<Note>) {
    if (!selected) return;
    setPrefs(p => ({ ...p, notes: p.notes.map(n => n.id === selected.id ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n) }));
  }
  function remove() {
    if (!selected || !window.confirm(t('Apagar esta nota deste navegador? Exporte uma cópia antes se quiser preservá-la.'))) return;
    setPrefs(p => ({ ...p, notes: p.notes.filter(n => n.id !== selected.id) })); select(''); notify('Nota apagada deste navegador.');
  }
  return <><div className="notes-toolbar"><label className="search-box"><Search size={18}/><input aria-label="Buscar anotações" placeholder="Procure nas suas notas…" value={query} onChange={e => setQuery(e.target.value)}/></label><Select label="Filtrar região" value={region} onChange={setRegion} options={[{ value: '', label: 'Todas as regiões' }, ...entries.filter(e => e.category === 'LUGARES').map(e => ({ value: e.id, label: e.title }))]}/><button className="button lime" onClick={create}><Plus size={17}/>Nova nota</button></div>
    {allowed.length !== prefs.notes.length && <p className="protected-note"><EyeOff size={16}/> Algumas notas estão ocultas pela proteção de spoilers ou por um verbete vinculado indisponível.</p>}
    <div className="notes-layout"><div className="notes-list" aria-label="Suas anotações">{visible.length ? visible.map(n => <button key={n.id} onClick={() => select(n.id)} className={selected?.id === n.id ? 'selected' : ''}><strong data-no-translate>{n.title || t('Sem título')}</strong><span data-no-translate>{n.body.slice(0, 100) || t('Sua próxima descoberta começa aqui.')}</span><small>{new Date(n.updatedAt).toLocaleDateString(getLocale())}{n.spoiler ? ' · spoiler' : ''}</small></button>) : <div className="notes-empty"><NotebookPen size={25}/><p>Nenhuma nota com esses filtros. Crie um registro ou altere a busca.</p></div>}</div>
      {selected ? <section className="note-editor" key={selected.id}><div className="note-editor-top"><span>REGISTRO AUTOMÁTICO NESTE NAVEGADOR</span><button className="icon-button danger" aria-label="Apagar nota selecionada" onClick={remove}><Trash2 size={17}/></button></div><label className="field-label">Título<input ref={titleRef} value={selected.title} maxLength={160} onChange={e => update({ title: e.target.value })}/></label><label className="field-label">Sua anotação<textarea value={selected.body} maxLength={8000} rows={10} onChange={e => update({ body: e.target.value })} placeholder="O que você viu? O que quer retomar?"/></label><div className="note-editor-bottom"><Select label="Relacionar à região" value={selected.regionId} onChange={regionId => update({ regionId })} options={[{ value: '', label: 'Sem região específica' }, ...entries.filter(e => e.category === 'LUGARES').map(e => ({ value: e.id, label: e.title }))]}/><label className="checkbox-label"><input type="checkbox" checked={selected.spoiler} onChange={e => update({ spoiler: e.target.checked })}/>Contém spoiler{!prefs.spoilers ? ' (será ocultada)' : ''}</label></div>{selected.entryId && <button className="text-button" onClick={() => go(`entry/${selected.entryId}`)}><BookOpen size={17}/>Abrir verbete vinculado</button>}<p className="helper-text">{selected.body.length}/8000 caracteres. Não inclua senhas ou códigos de jogo.</p></section> : <div className="note-editor"><Empty title="Dê espaço para a sua descoberta." description="Selecione uma nota da lista ou crie um registro. Você também pode anotar diretamente na página de um verbete." action="Criar uma nota" onAction={create}/></div>}
    </div>
  </>;
}
function Backup() {
  const { prefs, setPrefs, notify } = useLeonida();
  const [pasted, setPasted] = useState('');
  const [pending, setPending] = useState<Preferences | null>(null); const [error, setError] = useState(''); const fileRef = useRef<HTMLInputElement>(null);
  function download() {
    const url = URL.createObjectURL(new Blob([backupText(prefs)], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = `leonida-caderno-${new Date().toISOString().slice(0, 10)}.json`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('Cópia do caderno preparada para download.');
  }
  async function inspect(file?: File) {
    setError(''); setPending(null); if (!file) return;
    try { if (file.size > MAX_BACKUP_BYTES) throw new Error('O arquivo excede o limite de 8 MB.'); setPending(parseBackup(await file.text())); }
    catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível abrir a cópia.'); }
    if (fileRef.current) fileRef.current.value = '';
  }
  function merge() {
    if (!pending) return;
    try { const merged = mergePreferences(prefs, pending); setPrefs(merged); setPending(null); notify('Cópia mesclada. Sua proteção de spoilers e a ordem do roteiro foram preservadas.'); }
    catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível mesclar.'); }
  }
  function inspectPasted() {
    setError(''); setPending(null);
    try { setPending(parseBackup(pasted)); }
    catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível analisar o JSON.'); }
  }
  return <><div className="backup-grid"><section className="panel"><Download size={29}/><h2>Leve seu caderno com você.</h2><p>Exporte favoritos, leituras, visitas, roteiro, notas e resultados de quiz em JSON. O arquivo pode conter notas sinalizadas como spoiler.</p><button className="button lime" onClick={download}><Download size={17}/>Exportar cópia pessoal</button><p className="helper-text">A exportação acontece no seu navegador. O arquivo não é enviado para um servidor.</p></section><section className="panel"><FileUp size={29}/><h2>Continue a partir de uma cópia.</h2><p>Escolha uma exportação Leonida versão 2 de até 8 MB. Confira o resumo antes de mesclar. Notas com o mesmo identificador mantêm a versão mais recente.</p><input className="sr-only" ref={fileRef} type="file" accept=".json,application/json" onChange={e => inspect(e.target.files?.[0])}/><button className="button outline" onClick={() => fileRef.current?.click()}><FileUp size={17}/>Escolher arquivo JSON</button></section></div>
    <details className="paste-backup"><summary>Ou cole o conteúdo JSON de uma cópia</summary><p>Uma alternativa para quando o seletor de arquivos não estiver disponível. O texto é analisado apenas neste navegador.</p><label className="field-label">JSON da cópia<textarea value={pasted} onChange={e => setPasted(e.target.value)} maxLength={MAX_BACKUP_BYTES + 1} rows={7} placeholder="Cole aqui o JSON exportado pelo Leonida…"/></label><button className="button outline" disabled={!pasted.trim()} onClick={inspectPasted}>Analisar JSON colado</button></details>{error && <p className="form-error" role="alert">{error}</p>}{pending && <section className="import-preview" aria-label="Resumo da cópia"><h3>Confira antes de mesclar</h3><p>{pending.notes.length} notas · {pending.favorites.length} favoritos · {pending.read.length} leituras · {pending.quizHistory.length} resultados</p><p>Favoritos e marcações serão unidos. Seu roteiro atual e sua proteção de spoilers permanecem como estão.</p><div className="inline-actions"><button className="button lime" onClick={merge}>Mesclar esta cópia</button><button className="button outline" onClick={() => setPending(null)}>Cancelar</button></div></section>}
    <section className="data-warning"><h3>Sobre seus dados</h3><p>Sem conta e sem sincronização com o console. Limpar os dados do navegador pode apagar este caderno. Exporte uma cópia se quiser preservar suas anotações.</p><details><summary>Apagar meus registros deste navegador</summary><p>Isso remove notas, favoritos, leituras, visitas, roteiro, desafios e histórico do quiz. A proteção de spoilers será ativada.</p><button className="button danger-outline" onClick={() => { if (window.confirm(t('Apagar todos os registros do caderno deste navegador? Esta ação não pode ser desfeita sem uma cópia exportada.'))) { setPrefs({ ...initialPreferences }); setPending(null); notify('Registros locais apagados.'); } }}>Apagar meus registros locais</button></details></section>
  </>;
}
