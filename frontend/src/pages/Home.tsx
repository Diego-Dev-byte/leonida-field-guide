import { BookOpen, Check, Compass, Gamepad2, MapPin, NotebookPen, Route, ShieldCheck, Sparkles, Sun, Users } from 'lucide-react';
import { useLeonida } from '../state/LeonidaContext';
import { go } from '../routing';
import { toggleItem } from '../catalog';
import { Card } from '../components/shared';

const checklist = ['Ajustar áudio, brilho e legendas', 'Conhecer os protagonistas', 'Escolher a primeira região', 'Salvar um guia para consultar depois'];
export default function Home() {
  const { entries, prefs, setPrefs } = useLeonida();
  const cards = ['texto-legendas', 'sessao-30', 'atlas-observacao'].map(id => entries.find(e => e.id === id)).filter(e => !!e);
  return <>
    <section className="hero"><img className="hero-art" src="/images/hero.jpg" alt="Arte oficial de GTA VI" fetchPriority="high"/><div className="hero-shade"/><div className="hero-content">
      <div className="edition"><span/> WIKI INDEPENDENTE + CADERNO DE EXPLORAÇÃO</div><h1 data-page-title tabIndex={-1}>A vida acontece<br/>fora da <em>missão.</em></h1>
      <p>Aprenda o que precisa. Planeje seu próximo desvio.<br className="desktop-break"/> Guarde as descobertas que só você fez.</p>
      <div className="hero-actions"><button className="button lime" onClick={() => go('tools/planner')}><Route size={18}/>Planejar minha sessão</button><button className="button glass" onClick={() => go('wiki')}><BookOpen size={18}/>Explorar a wiki</button></div>
      <div className="hero-bottom"><span><MapPin size={15}/>LEONIDA, DO SEU JEITO</span><span>INFORMAÇÃO COM FONTE. ESPAÇO PARA DESCOBRIR.</span></div>
    </div><div className="hero-stamp"><Sun size={28}/><span>WELCOME TO<br/><strong>the sunshine state</strong></span></div></section>
    <div className="ticker"><span>EXPLORE COM INTENÇÃO</span><span>✦</span><span>GUARDE SUAS DESCOBERTAS</span><span>✦</span><span>COMPARE. APRENDA. VOLTE.</span><span>✦</span><span>SEM ESTRAGAR A HISTÓRIA</span></div>
    <div className="content-wrap">
      <section className="home-value"><div><p className="overline">MAIS DO QUE UMA VITRINE DO JOGO</p><h2>O seu jeito de jogar<br/>merece um lugar.</h2><p>A informação oficial é o ponto de partida. Aqui você transforma leitura em roteiro, dúvidas em notas e curiosidade em novas formas de explorar.</p></div>
        <div className="value-links"><button onClick={() => go('tools/planner')}><Route/><span><strong>Um plano que cabe na sua sessão</strong><small>Escolha um tema, monte uma ordem e ajuste do seu jeito.</small></span></button><button onClick={() => go('notebook/notes')}><NotebookPen/><span><strong>Um caderno que é só seu</strong><small>Anotações, favoritos e cópia exportável, sem precisar de conta.</small></span></button><button onClick={() => go('tools/quiz')}><Sparkles/><span><strong>Conhecimento para colocar à prova</strong><small>Quiz com explicações e links para aprofundar cada resposta.</small></span></button></div>
      </section>
      <section className="discovery-section compact-section"><div className="section-heading"><div><p className="overline">ESCOLHA UM CAMINHO</p><h2>Por onde você quer começar?</h2></div><span className="small-note">{entries.length} verbetes disponíveis com sua preferência de spoilers.</span></div><div className="category-grid">{[
        { id: 'PERSONAGENS', title: 'Personagens', detail: 'Perfis e conexões de apresentação', Icon: Users },
        { id: 'LUGARES', title: 'Regiões', detail: 'Contexto e exercícios de observação', Icon: MapPin },
        { id: 'DICAS', title: 'Dicas & guias', detail: 'Configurações e métodos práticos', Icon: Gamepad2 },
        { id: 'CURIOSIDADES', title: 'Curiosidades', detail: 'Ambientação e informação com fonte', Icon: Compass },
      ].map(({ id, title, detail, Icon }, i) => <button key={id} className="category-tile" onClick={() => go(`wiki/${id}`)}><span className={`tile-icon tile-${i}`}><Icon size={22}/></span><span><strong>{title}</strong><small>{detail}</small></span></button>)}</div></section>
      <section className="library-section"><div className="section-heading"><div><p className="overline">VALE A LEITURA</p><h2>Menos tentativa.<br className="mobile-only"/> Mais descoberta.</h2></div><button className="text-button" onClick={() => go('wiki/DICAS')}>Todos os guias<BookOpen size={18}/></button></div><div className="cards-grid">{cards.map(e => <Card key={e.id} entry={e}/>)}</div></section>
      <section className="home-workbench"><div><p className="overline">SEU PRÓXIMO DESVIO COMEÇA AQUI</p><h2>Um mundo para conhecer.<br/><em>Um jeito próprio de olhar.</em></h2><p>Compare regiões antes de escolher sua próxima parada. Ou deixe um desafio de observação dar o tema da sua sessão.</p><div className="inline-actions"><button className="button lime" onClick={() => go('tools/compare')}>Comparar regiões</button><button className="button outline" onClick={() => go('tools/challenges')}>Escolher um desafio</button></div></div><div className="home-metrics"><div><strong>{entries.filter(e => e.category === 'LUGARES').length}</strong><span>regiões no atlas</span></div><div><strong>9</strong><span>desafios editoriais</span></div><div><strong>{prefs.notes.length}</strong><span>notas no seu caderno</span></div><p>Seu registro pessoal, sem sincronização com o console.</p></div></section>
      <section className="home-workbench"><div><p className="overline">HISTÓRIAS QUE SE ENCONTRAM</p><h2>Seu próximo encontro<br/>começa na comunidade.</h2><p>Compartilhe experiências, faça perguntas e troque dicas com outras pessoas. Um mural com comentários, curtidas e cuidado com spoilers.</p><button className="button lime" onClick={() => go('community')}><Users size={18}/>Conhecer a comunidade</button></div><div><MessageCommunity/></div></section>
      <section className="starter-section"><div><span className="starter-icon"><Gamepad2 size={29}/></span><p className="overline">ACABOU DE CHEGAR?</p><h2>O melhor começo<br/>é o seu.</h2><p>Prepare o básico e deixe a descoberta acontecer.</p><button className="text-button" onClick={() => go('entry/primeiros-passos')}>Ler os primeiros passos<BookOpen size={18}/></button></div><div className="checklist"><div className="checklist-heading"><span>ANTES DE PEGAR A ESTRADA</span><strong>{checklist.filter((_, i) => prefs.checklist.includes(String(i))).length}/4</strong></div>{checklist.map((item, i) => <label key={item} className={prefs.checklist.includes(String(i)) ? 'checked' : ''}><input type="checkbox" checked={prefs.checklist.includes(String(i))} onChange={() => setPrefs(p => ({ ...p, checklist: toggleItem(p.checklist, String(i)) }))}/><span className="custom-check"><Check size={15}/></span><span>{item}</span></label>)}<p><ShieldCheck size={14}/> Salvo neste navegador.</p></div></section>
    </div>
  </>;
}
function MessageCommunity() { return <div className="community-guidelines"><Users size={30}/><h2>Experiências · Dicas · Dúvidas · Fotografia</h2><p>Leia livremente. Crie uma conta para participar. Seu caderno pessoal continua separado do mural.</p></div>; }
