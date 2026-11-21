import { t } from '../i18n/locale';
import { useEffect, useRef, useState } from 'react';
import { Check, HelpCircle, RefreshCw, X } from 'lucide-react';
import { useLeonida } from '../state/LeonidaContext';
import type { QuizQuestion, QuizResult } from '../types';
import { go } from '../routing';
import { Select } from '../components/shared';

function validQuestions(value: unknown): value is QuizQuestion[] {
  return Array.isArray(value) && value.length > 0 && value.every(q => q && typeof q.id === 'string' && typeof q.topic === 'string' && typeof q.prompt === 'string' && Array.isArray(q.options) && q.options.length >= 2 && q.options.every((o: unknown) => typeof o === 'string'));
}
export default function Quiz() {
  const questionFocus = useRef<HTMLHeadingElement>(null);
  const { prefs, setPrefs, notify } = useLeonida();
  const [all, setAll] = useState<QuizQuestion[]>([]); const [offline, setOffline] = useState(false); const [loadError, setLoadError] = useState('');
  const [topic, setTopic] = useState('todos'); const [deck, setDeck] = useState<QuizQuestion[]>([]); const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, QuizResult & { chosen: number }>>({});
  const [busy, setBusy] = useState(false); const [finished, setFinished] = useState(false); const [answerError, setAnswerError] = useState(''); const [retry, setRetry] = useState(0);
  useEffect(() => {
    const frame = requestAnimationFrame(() => questionFocus.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [index, deck.length, finished]);
  useEffect(() => {
    const controller = new AbortController(); let alive = true;
    (async () => {
      setLoadError('');
      try {
        const response = await fetch('/api/quiz', { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(4000)]) });
        if (!response.ok) throw new Error(); const data: unknown = await response.json(); if (!validQuestions(data)) throw new Error();
        if (alive) { setAll(data); setOffline(false); }
      } catch {
        if (!alive) return;
        try {
          const response = await fetch('/quiz.json', { signal: controller.signal }); if (!response.ok) throw new Error();
          const data: unknown = await response.json(); if (!validQuestions(data)) throw new Error();
          if (alive) { setAll(data); setOffline(true); }
        } catch { if (alive) setLoadError('Não foi possível carregar as perguntas.'); }
      }
    })(); return () => { alive = false; controller.abort(); };
  }, [retry]);
  function start() {
    const next = all.filter(q => topic === 'todos' || q.topic === topic).slice();
    for (let i = next.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [next[i], next[j]] = [next[j], next[i]]; }
    setDeck(next); setIndex(0); setAnswers({}); setFinished(false); setAnswerError('');
  }
  const question = deck[index]; const result = question ? answers[question.id] : undefined;
  const score = Object.values(answers).filter(a => a.correct).length;
  async function answer(chosen: number) {
    if (busy || result || !question) return;
    setBusy(true); setAnswerError('');
    try {
      let evaluation: QuizResult;
      try {
        if (offline) throw new Error();
        const response = await fetch(`/api/quiz/check?id=${encodeURIComponent(question.id)}&answer=${chosen}`, { signal: AbortSignal.timeout(4500) });
        if (!response.ok) throw new Error(); evaluation = await response.json();
        if (typeof evaluation.correct !== 'boolean' || !Number.isInteger(evaluation.correctIndex) || evaluation.correctIndex < 0 || evaluation.correctIndex >= question.options.length || typeof evaluation.explanation !== 'string') throw new Error();
      } catch {
        const response = await fetch('/quiz.json'); if (!response.ok) throw new Error();
        const snapshot: unknown = await response.json(); if (!validQuestions(snapshot)) throw new Error();
        const local = snapshot.find(q => q.id === question.id);
        if (!local || !Number.isInteger(local.correctIndex) || !local.explanation || !local.entryId) throw new Error();
        evaluation = { correct: chosen === local.correctIndex, correctIndex: local.correctIndex!, explanation: local.explanation, entryId: local.entryId }; setOffline(true);
      }
      setAnswers(previous => ({ ...previous, [question.id]: { ...evaluation, chosen } }));
    } catch { setAnswerError('A resposta não pôde ser conferida. Tente selecionar uma alternativa novamente.'); }
    finally { setBusy(false); }
  }
  function finish() {
    if (Object.keys(answers).length !== deck.length) return;
    setFinished(true); const now = new Date().toISOString();
    setPrefs(p => ({ ...p, quizHistory: [...p.quizHistory, { id: `quiz-${crypto.randomUUID()}`, topic, score, total: deck.length, date: now }].slice(-30) }));
    notify('Resultado guardado no seu caderno.');
  }
  const best = prefs.quizHistory.filter(r => r.topic === topic).reduce((previous, run) => Math.max(previous, run.score / run.total), 0);
  return <div className="quiz-workspace"><div className="tool-heading"><div><h2>O quiz também ensina.</h2><p>Sem cronômetro. Cada resposta vem com explicação e uma leitura relacionada. As perguntas tratam de apresentação e uso da wiki, sem desfechos da campanha.</p></div><HelpCircle size={32}/></div>
    {offline && <p className="offline-note" role="status">Quiz local: as respostas estão sendo conferidas pelo catálogo de contingência.</p>}
    {loadError ? <div className="empty-state" role="alert"><p>{loadError}</p><button className="button lime" onClick={() => setRetry(r => r + 1)}>Tentar novamente</button></div> : !deck.length ? <div className="quiz-start panel"><p className="overline">CURIOSIDADE EM PRÁTICA</p><h3>Escolha o tema da rodada.</h3><Select label="Tema do quiz" value={topic} onChange={setTopic} options={[{ value: 'todos', label: 'Todos os temas' }, { value: 'regioes', label: 'Regiões' }, { value: 'personagens', label: 'Personagens' }, { value: 'guias', label: 'Guias e método' }]}/><p>{all.filter(q => topic === 'todos' || q.topic === topic).length} perguntas · explicações a cada resposta{best > 0 ? ` · seu melhor resultado: ${Math.round(best * 100)}%` : ''}</p><button className="button lime" disabled={!all.length} onClick={start}>{all.length ? 'Começar rodada' : 'Carregando perguntas…'}</button></div> : finished ? <section className="quiz-finish"><div className="quiz-score"><span>RODADA CONCLUÍDA</span><strong>{score}<small>/{deck.length}</small></strong><h3 ref={questionFocus} tabIndex={-1}>{score === deck.length ? 'Um olhar atento para Leonida.' : 'Cada resposta abre um novo caminho.'}</h3><p>Seu resultado foi guardado. Revise as explicações para continuar aprendendo.</p><div className="inline-actions"><button className="button lime" onClick={start}><RefreshCw size={17}/>Praticar novamente</button><button className="button outline" onClick={() => { setDeck([]); setFinished(false); }}>Escolher outro tema</button></div></div><div className="quiz-review">{deck.map(q => { const r = answers[q.id]; return <article key={q.id}><span className={r.correct ? 'answer-correct' : 'answer-wrong'}>{r.correct ? <Check size={16}/> : <X size={16}/>} {r.correct ? 'Resposta correta' : 'Para revisar'}</span><h4>{q.prompt}</h4><p>{r.explanation}</p><button className="text-button" onClick={() => go(`entry/${r.entryId}`)}>Aprofundar no verbete</button></article>; })}</div></section> : question && <section className="quiz-question panel"><div className="quiz-topline"><span>Pergunta {index + 1} de {deck.length}</span><span>{score} {score === 1 ? 'acerto' : 'acertos'}</span></div><progress aria-label="Progresso da rodada" value={index + (result ? 1 : 0)} max={deck.length}/><h3 ref={questionFocus} tabIndex={-1}>{question.prompt}</h3><div className="answer-options">{question.options.map((option, i) => <button key={option} disabled={busy || !!result} onClick={() => answer(i)} className={result ? i === result.correctIndex ? 'correct' : i === result.chosen ? 'wrong' : '' : ''}><span>{String.fromCharCode(65 + i)}</span>{option}{result && i === result.correctIndex && <Check size={18}/>}</button>)}</div>{busy && <p role="status">Conferindo a resposta…</p>}{answerError && <p className="form-error" role="alert">{answerError}</p>}{result && <div className={`answer-explanation ${result.correct ? 'correct' : 'wrong'}`} role="status"><strong>{result.correct ? 'Você acertou.' : `A resposta é: ${question.options[result.correctIndex]}.`}</strong><p>{result.explanation}</p><a className="text-button" href={`#/entry/${result.entryId}`} target="_blank" rel="noreferrer">Ler o assunto em outra aba</a></div>}<div className="quiz-bottom"><button className="text-button" onClick={() => { if (window.confirm(t('Encerrar esta rodada sem registrar o resultado?'))) { setDeck([]); setAnswers({}); } }}>Sair da rodada</button>{result && <button className="button lime" onClick={() => index === deck.length - 1 ? finish() : setIndex(i => i + 1)}>{index === deck.length - 1 ? 'Ver meu resultado' : 'Próxima pergunta'}</button>}</div></section>}
  </div>;
}
