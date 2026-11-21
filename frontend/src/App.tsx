import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { BookOpen, Check, Eye, Heart, Menu, Search, ShieldCheck, Sun, X } from 'lucide-react';
import { LeonidaProvider, useLeonida } from './state/LeonidaContext';
import { go, parseRoute } from './routing';
import { CatalogNotice, Loading } from './components/shared';
import Home from './pages/Home';
import Library from './pages/Library';
import Reader from './pages/Reader';
import Discoveries from './pages/Discoveries';
import Atlas from './pages/Atlas';
import LanguageSwitch from './i18n/LanguageSwitch';
import { t, useLanguage } from './i18n/locale';

const Tools = lazy(() => import('./pages/Tools'));
const Notebook = lazy(() => import('./pages/Notebook'));
const Community = lazy(() => import('./pages/Community'));

export default function App() { return <LeonidaProvider><Shell/></LeonidaProvider>; }
function Shell() {
  const language = useLanguage();
  const { prefs, setPrefs, entries, status, toast, notify } = useLeonida();
  const [route, setRoute] = useState(() => parseRoute(window.location.hash));
  const [menu, setMenu] = useState(false); const pendingSearch = useRef(false);
  const previousRoute = useRef(route);
  useEffect(() => {
    const handler = () => { setRoute(parseRoute(window.location.hash)); setMenu(false); };
    window.addEventListener('hashchange', handler); return () => window.removeEventListener('hashchange', handler);
  }, []);
  useEffect(() => {
    const previous = previousRoute.current;
    previousRoute.current = route;
    if (previous.page === 'map' && route.page === 'map' && previous.section !== route.section) return;
    window.scrollTo({ top: 0, behavior: 'instant' });
    const frame = requestAnimationFrame(() => {
      if (pendingSearch.current) {
        const field = document.querySelector<HTMLInputElement>('#library-search');
        if (field) { field.focus(); pendingSearch.current = false; return; }
      }
      document.querySelector<HTMLElement>('[data-page-title]')?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [route.page, route.entryId, route.section, status]);
  useEffect(() => {
    const names: Record<string, string> = { home: 'Seu caderno de exploração', wiki: 'Wiki', map: 'Atlas', discoveries: 'Curiosidades', tools: 'Laboratório', notebook: 'Meu caderno', community: 'Comunidade' };
    document.title = `${t(route.page === 'entry' ? entries.find(e => e.id === route.entryId)?.title || 'Verbete' : names[route.page])} · Leonida GTA VI`;
  }, [route.page, route.entryId, entries, language]);
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        const field = document.querySelector<HTMLInputElement>('#library-search');
        if (field) field.focus(); else { pendingSearch.current = true; go('wiki'); }
      }
    };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, []);
  const nav = [{ id: 'home', label: 'Descobrir' }, { id: 'wiki', label: 'A wiki' }, { id: 'map', label: 'Atlas' }, { id: 'discoveries', label: 'Curiosidades' }, { id: 'tools', label: 'Laboratório' }, { id: 'community', label: 'Comunidade' }, { id: 'notebook', label: 'Meu caderno' }];
  return <>
    <a className="skip-link" href="#main" onClick={e => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Pular para o conteúdo</a>
    <header className="header"><div className="header-inner"><button className="brand" aria-label="Leonida, página inicial" onClick={() => go('home')}><span className="brand-mark">L<span>✦</span></span><span>LEONIDA<small>GTA VI FIELD GUIDE</small></span></button>
      <nav className={`main-nav ${menu ? 'menu-open' : ''}`} aria-label="Navegação principal">{nav.map(n => <button key={n.id} className={route.page === n.id || (n.id === 'wiki' && route.page === 'entry') ? 'nav-active' : ''} aria-current={route.page === n.id ? 'page' : undefined} onClick={() => { go(n.id); setMenu(false); }}>{n.label}</button>)}</nav>
      <div className="header-tools"><button className="icon-button global-search" aria-label="Abrir busca da wiki" onClick={() => { const field = document.querySelector<HTMLInputElement>('#library-search'); if (field) field.focus(); else { pendingSearch.current = true; go('wiki'); } }}><Search size={18}/></button><button className={`spoiler-toggle ${prefs.spoilers ? 'spoilers-off' : ''}`} aria-pressed={!prefs.spoilers} onClick={() => setPrefs(p => ({ ...p, spoilers: !p.spoilers }))}>{prefs.spoilers ? <Eye size={16}/> : <ShieldCheck size={16}/>}<span>{prefs.spoilers ? 'Spoilers liberados' : 'Sem spoilers'}</span></button><button className="icon-button menu-toggle" onClick={() => setMenu(!menu)} aria-label={menu ? 'Fechar navegação' : 'Abrir navegação'} aria-expanded={menu}>{menu ? <X/> : <Menu/>}</button></div>
    </div></header>
    <div className="content-wrap language-toolbar"><LanguageSwitch/>{language === 'en' && <p data-no-translate>English translation of the interface and wiki. Community posts and personal notes stay in their original language. Wiki text is machine translated; check the linked sources when needed.</p>}</div>
    <main id="main" tabIndex={-1}><div className="content-wrap global-status"><CatalogNotice/>{status === 'loading' && <Loading/>}</div>
      {(route.page === 'discoveries' || route.page === 'community' || (status !== 'loading' && (status !== 'error' || route.page === 'notebook'))) && <Suspense fallback={<Loading/>}>
        {route.page === 'home' ? <Home/> : <div className="content-wrap">{route.page === 'discoveries' && <Discoveries/>} {route.page === 'wiki' && <Library section={route.section}/>} {route.page === 'map' && <Atlas regionId={route.section}/>} {route.page === 'entry' && <Reader key={route.entryId} id={route.entryId}/>} {route.page === 'tools' && <Tools section={route.section}/>} {route.page === 'notebook' && <Notebook section={route.section}/>} {route.page === 'community' && <Community/>}</div>}
      </Suspense>}
      <div className="content-wrap"><section className="editorial-note"><span className="note-icon"><Heart size={23}/></span><div><h3>Informação com fonte. Espaço para descobrir.</h3><p>Uma wiki independente com guias de uso, métodos editoriais e um caderno pessoal. Ferramentas do site não alteram o progresso no jogo.</p></div><button className="text-button" onClick={() => go('entry/fontes-wiki')}>Nosso método<BookOpen size={16}/></button></section></div>
    </main>
    <footer><div className="footer-top"><button className="brand footer-brand" onClick={() => go('home')}><span className="brand-mark">L<span>✦</span></span><span>LEONIDA<small>GTA VI FIELD GUIDE</small></span></button><p>O próximo desvio pode ser a melhor parte.</p><button className="text-button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>Voltar ao topo</button></div><div className="footer-bottom"><p>Projeto acadêmico independente. Sem afiliação à Rockstar Games.<br/>GTA e imagens oficiais © Rockstar Games. Uso ilustrativo com atribuição.</p><span>FEITO PARA EXPLORAR.<Sun size={16}/></span></div></footer>
    {toast && <div className="toast" role="status"><Check size={17}/>{toast}<button aria-label="Fechar aviso" onClick={() => notify('')}><X size={16}/></button></div>}
  </>;
}
