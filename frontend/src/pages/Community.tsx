import { useCallback, useEffect, useRef, useState } from 'react';
import { getLocale } from '../i18n/locale';
import { Heart, LogOut, MessageCircle, RefreshCw, Search, Send, ShieldCheck, Trash2, Users } from 'lucide-react';
import { PageIntro, Select } from '../components/shared';
import { useLeonida } from '../state/LeonidaContext';
import { CommunityError, communityRequest, filterPosts, topics } from '../community';
import type { CommunityPost, CommunityUser } from '../community';

const date = (value: string) => new Intl.DateTimeFormat(getLocale(), { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value));
export default function Community() {
  const { prefs, notify } = useLeonida();
  const [user, setUser] = useState<CommunityUser | null>(null);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true), [online, setOnline] = useState(false);
  const [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const [register, setRegister] = useState(false), [query, setQuery] = useState(''), [topic, setTopic] = useState(''), [mine, setMine] = useState(false);
  const version = useRef(0);
  const refresh = useCallback(async () => {
    const request = ++version.current;
    try {
      const [me, feed] = await Promise.all([
        communityRequest<CommunityUser | null>('me'),
        communityRequest<CommunityPost[]>(`posts?spoilers=${prefs.spoilers}`),
      ]);
      if (request !== version.current) return;
      setUser(me); setPosts(feed); setOnline(true); setError('');
    } catch (e) {
      if (request !== version.current) return;
      setOnline(false); setError(e instanceof Error ? e.message : 'A comunidade está indisponível.');
    } finally { if (request === version.current) setLoading(false); }
  }, [prefs.spoilers]);
  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, 20000);
    return () => { clearInterval(timer); version.current++; };
  }, [refresh]);
  async function action(work: () => Promise<unknown>, message: string) {
    if (busy) return false;
    setBusy(true); setError('');
    try { await work(); notify(message); await refresh(); return true; }
    catch (e) {
      if (e instanceof CommunityError && e.status === 401) setUser(null);
      setError(e instanceof Error ? e.message : 'Não foi possível concluir. Tente novamente.'); return false;
    } finally { setBusy(false); }
  }
  const visible = filterPosts(posts, prefs.spoilers, topic, query, mine && user ? user.id : undefined);
  return <section className="workspace-page community-page">
    <PageIntro eyebrow="A COMUNIDADE LEONIDA" title="Todo desvio rende uma história." description="Compartilhe seu jeito de explorar, troque dicas e encontre outras perspectivas. Este mural é feito por quem participa."/>
    <div className="community-banner"><Users size={32}/><div><h2>O guia é o começo. A conversa continua aqui.</h2><p>Experiências dos jogadores, com espaço para dúvidas e descobertas.</p></div><span><ShieldCheck size={18}/>{prefs.spoilers ? 'Spoilers liberados' : 'Proteção de spoilers ativa'}</span></div>
    {error && <div className="community-error" role="alert"><span>{error} {!online && 'Nenhuma publicação é salva apenas no navegador.'}</span><button className="text-button" disabled={busy} onClick={() => void refresh()}><RefreshCw size={16}/>Tentar novamente</button></div>}
    <div className="community-layout"><div className="community-feed">
      {user ? <Composer busy={busy || !online} name={user.name} publish={(body, theme, spoiler) => action(() => communityRequest('posts', { body, topic: theme, spoiler: String(spoiler) }), 'Sua experiência foi compartilhada.')}/> : <div className="community-invite"><MessageCircle size={23}/><div><h2>Qual foi o seu último desvio?</h2><p>Leia as conversas à vontade. Entre ou crie uma conta para compartilhar a sua.</p><a href="#community-account" onClick={e => { e.preventDefault(); document.getElementById('community-handle')?.focus(); }}>Participar da comunidade</a></div></div>}
      <div className="community-filters"><label className="community-search"><Search size={18}/><input aria-label="Buscar experiências ou pessoas" placeholder="Buscar experiências ou pessoas" value={query} onChange={e => setQuery(e.target.value)}/></label><Select label="Tema" value={topic} onChange={setTopic} options={[{ value: '', label: 'Todos os temas' }, ...topics]}/></div>
      <div className="community-feed-heading"><div><h2>{mine && user ? 'Minhas publicações' : 'Conversas da comunidade'}</h2><p>Mais recentes primeiro · atualização a cada 20 segundos</p></div><button className="icon-button" aria-label="Atualizar conversas" disabled={busy || loading} onClick={() => void refresh()}><RefreshCw size={18}/></button></div>
      {user && <label className="checkbox-label community-mine"><input type="checkbox" checked={mine} onChange={e => setMine(e.target.checked)}/>Mostrar apenas minhas publicações</label>}
      {loading ? <p role="status">Carregando a comunidade…</p> : visible.length === 0 ? <div className="community-empty"><Users size={32}/><h3>{posts.length ? 'Nenhuma conversa com estes filtros.' : 'O mural está esperando a primeira história.'}</h3><p>{posts.length ? 'Ajuste a busca, o tema ou sua preferência de spoilers.' : 'Compartilhe uma experiência, uma pergunta ou uma dica para começar.'}</p></div> : visible.map(post => <PostCard key={post.id} post={post} user={user} disabled={busy || !online} act={action}/>)}
    </div><aside className="community-sidebar">
      <section className="community-account" id="community-account">{user ? <><div className="community-avatar">{user.name.slice(0, 1).toUpperCase()}</div><p className="overline">SEU PERFIL</p><h2 data-no-translate>{user.name}</h2><p data-no-translate>@{user.handle}</p><p>Você faz parte desta conversa. Suas publicações ficam no mural desta instalação.</p><button className="button outline" disabled={busy} onClick={() => void action(async () => { await communityRequest('logout', {}); setUser(null); setMine(false); }, 'Você saiu da conta.')}><LogOut size={16}/>Sair da conta</button></> : <><p className="overline">SEU LUGAR NA CONVERSA</p><h2>{register ? 'Chegue mais.' : 'Bom ter você por aqui.'}</h2><p>{register ? 'Crie seu perfil e compartilhe suas experiências.' : 'Entre para publicar, curtir e responder.'}</p><form onSubmit={async e => {
        e.preventDefault(); const form = e.currentTarget; const values = new FormData(form);
        const ok = await action(() => communityRequest<CommunityUser>(register ? 'register' : 'login', Object.fromEntries([...values].map(([k, v]) => [k, String(v)]))).then(setUser), register ? 'Bem-vindo à comunidade!' : 'Você entrou na comunidade.');
        if (ok) form.reset();
      }}>
        {register && <label>Como quer ser chamado?<input name="name" required minLength={2} maxLength={40} autoComplete="nickname"/></label>}
        <label>Usuário<input id="community-handle" name="handle" required minLength={3} maxLength={24} pattern="[A-Za-z0-9_]+" autoCapitalize="none" autoComplete="username" spellCheck={false}/></label>
        <label>Senha<input name="password" type="password" required minLength={8} maxLength={128} autoComplete={register ? 'new-password' : 'current-password'}/></label>
        <small>{register ? 'Usuário: 3–24 letras sem acento, números ou _. Senha: pelo menos 8 caracteres.' : 'Use o usuário e a senha desta comunidade.'}</small>
        <button className="button lime" disabled={busy || !online}>{busy ? 'Aguarde…' : register ? 'Criar minha conta' : 'Entrar'}</button>
      </form><button className="text-button community-auth-switch" disabled={busy} onClick={() => setRegister(!register)}>{register ? 'Já tenho conta · entrar' : 'Sou novo aqui · criar conta'}</button></> }</section>
      <section className="community-guidelines"><ShieldCheck size={23}/><h2>Uma boa conversa começa com respeito.</h2><p>Marque spoilers, acolha quem está chegando e evite informações pessoais.</p><p>Relatos são contribuições de usuários. Não são fatos oficiais ou guias verificados pela wiki.</p><p>Este mural é compartilhado pela mesma API. O caderno continua pessoal e não é publicado aqui.</p></section>
    </aside></div>
  </section>;
}

function Composer({ name, busy, publish }: { name: string; busy: boolean; publish: (body: string, topic: string, spoiler: boolean) => Promise<boolean> }) {
  const [body, setBody] = useState(''), [topic, setTopic] = useState('experiencias'), [spoiler, setSpoiler] = useState(false);
  return <form className="community-composer" onSubmit={async e => { e.preventDefault(); if (await publish(body, topic, spoiler)) { setBody(''); setSpoiler(false); } }}>
    <label htmlFor="community-body">Um novo relato, <span data-no-translate>{name}</span>?</label><textarea id="community-body" required maxLength={4000} rows={4} placeholder="Uma experiência, uma pergunta, um olhar diferente…" value={body} onChange={e => setBody(e.target.value)}/>
    <div className="community-compose-controls"><Select label="Tema da publicação" value={topic} onChange={setTopic} options={topics}/><label className="checkbox-label"><input type="checkbox" checked={spoiler} onChange={e => setSpoiler(e.target.checked)}/>Contém spoiler</label><span>{body.length}/4000</span></div>
    <button className="button lime" disabled={busy || !body.trim()}><Send size={16}/>Compartilhar experiência</button><small>Seu relato será visível para outras pessoas nesta comunidade.</small>
  </form>;
}

type Act = (work: () => Promise<unknown>, message: string) => Promise<boolean>;
function PostCard({ post, user, disabled, act }: { post: CommunityPost; user: CommunityUser | null; disabled: boolean; act: Act }) {
  const [expanded, setExpanded] = useState(false), [body, setBody] = useState(''), [spoiler, setSpoiler] = useState(false), [deleting, setDeleting] = useState(false);
  const request = (action: string, form: Record<string, string> = {}) => communityRequest(`posts/${post.id}/${action}`, form);
  return <article className="community-post"><header><div className="community-avatar">{post.author.name.slice(0, 1).toUpperCase()}</div><div className="community-author"><strong data-no-translate>{post.author.name}</strong><span data-no-translate>@{post.author.handle} · <time dateTime={post.createdAt}>{date(post.createdAt)}</time></span></div><span className="community-topic">{topics.find(t => t.value === post.topic)?.label}</span></header>
    {post.spoiler && <span className="community-spoiler">Contém spoiler</span>}<p className="community-post-body" data-no-translate>{post.body}</p>
    <div className="community-post-actions"><button disabled={disabled || !user} aria-pressed={post.liked} aria-label={`${post.liked ? 'Descurtir' : 'Curtir'} publicação de ${post.author.name}`} onClick={() => void act(() => request('like'), post.liked ? 'Curtida removida.' : 'Você curtiu esta experiência.')}><Heart size={18} fill={post.liked ? 'currentColor' : 'none'}/>{post.likeCount} curtidas</button><button aria-expanded={expanded} onClick={() => setExpanded(!expanded)}><MessageCircle size={18}/>{post.comments.length} comentários</button>{user?.id === post.author.id && <button className="community-delete" disabled={disabled} onClick={() => setDeleting(!deleting)}><Trash2 size={16}/>Excluir</button>}</div>
    {deleting && <div className="community-delete-confirm"><p>Excluir esta publicação e seus comentários?</p><button disabled={disabled} onClick={() => void act(() => request('delete'), 'Publicação excluída.')}>Sim, excluir</button><button disabled={disabled} onClick={() => setDeleting(false)}>Cancelar</button></div>}
    {!user && <p className="community-login-hint">Entre na sua conta para curtir e responder.</p>}
    {expanded && <section className="community-comments" aria-label={`Comentários da publicação de ${post.author.name}`}>
      {post.comments.length === 0 && <p>A conversa começa com a sua resposta.</p>}
      {post.comments.map(c => <div className="community-comment" key={c.id}><div><strong data-no-translate>{c.author.name}</strong><span data-no-translate>@{c.author.handle} · {date(c.createdAt)}</span>{c.spoiler && <span className="community-spoiler">Contém spoiler</span>}<p data-no-translate>{c.body}</p></div>{user?.id === c.author.id && <button disabled={disabled} aria-label={`Excluir seu comentário de ${date(c.createdAt)}`} onClick={() => void act(() => request('delete-comment', { commentId: c.id }), 'Comentário excluído.')}><Trash2 size={16}/></button>}</div>)}
      {user && <form onSubmit={async e => { e.preventDefault(); if (await act(() => request('comment', { body, spoiler: String(spoiler) }), 'Resposta publicada.')) { setBody(''); setSpoiler(false); } }}><label htmlFor={`reply-${post.id}`}>Sua resposta</label><textarea id={`reply-${post.id}`} required maxLength={1000} rows={2} value={body} onChange={e => setBody(e.target.value)} placeholder="Continue a conversa…"/><div><label className="checkbox-label"><input type="checkbox" checked={spoiler} onChange={e => setSpoiler(e.target.checked)}/>Contém spoiler</label><button className="button outline" disabled={disabled || !body.trim()}><Send size={15}/>Responder</button></div></form>}
    </section>}
  </article>;
}
