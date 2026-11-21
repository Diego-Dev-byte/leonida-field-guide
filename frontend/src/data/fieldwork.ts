export type Interest = 'contrastes' | 'natureza' | 'litoral' | 'urbano';
export type RegionProfile = { id: string; landscape: string; mood: string; interest: Interest[]; prompt: string; guide: string };
export const regionProfiles: RegionProfile[] = [
  { id: 'vice-city', landscape: 'Paisagem urbana', mood: 'Luz, arquitetura e movimento', interest: ['urbano', 'contrastes'], prompt: 'Encontre um detalhe que muda a sua leitura de uma rua.', guide: 'foto-estudo' },
  { id: 'leonida-keys', landscape: 'Paisagem costeira', mood: 'Água, margens e horizontes', interest: ['litoral', 'natureza'], prompt: 'Descreva o encontro entre água e construções.', guide: 'radio-podcasts' },
  { id: 'grassrivers', landscape: 'Paisagem de mangues', mood: 'Texturas e vegetação', interest: ['natureza', 'contrastes'], prompt: 'Compare um sinal visual e um sonoro com a cidade.', guide: 'atlas-observacao' },
  { id: 'port-gellhorn', landscape: 'Paisagem de antigo turismo', mood: 'Marcas de transformação', interest: ['contrastes', 'urbano'], prompt: 'Separe uma observação do que você interpretou.', guide: 'checagem-rumores' },
  { id: 'ambrosia', landscape: 'Paisagem ligada à indústria', mood: 'Escala e repetição', interest: ['urbano', 'contrastes'], prompt: 'Observe como grandes estruturas ocupam a paisagem.', guide: 'atlas-observacao' },
  { id: 'mount-kalaga', landscape: 'Paisagem de relevo', mood: 'Profundidade e horizonte', interest: ['natureza', 'contrastes'], prompt: 'Registre primeiro plano, meio e fundo de uma cena.', guide: 'foto-estudo' },
];
export function suggestItinerary(interest: Interest, minutes: number, visited: string[], preferNew: boolean) {
  const count = minutes <= 30 ? 1 : minutes <= 60 ? 2 : 3;
  return regionProfiles.map((r, index) => ({ id: r.id, index, score: (r.interest.includes(interest) ? 3 : 0) + (preferNew && !visited.includes(r.id) ? 5 : 0) }))
    .sort((a, b) => b.score - a.score || a.index - b.index).slice(0, count).map(r => r.id);
}
export const routePresets = [
  { id: 'contrastes', title: 'Entre dois mundos', description: 'Uma comparação editorial entre paisagens urbanas e naturais.', ids: ['vice-city', 'grassrivers', 'mount-kalaga'] },
  { id: 'litoral', title: 'Olhar para a margem', description: 'Um tema costeiro para orientar sua observação, sem calcular deslocamentos.', ids: ['leonida-keys', 'vice-city'] },
  { id: 'marcas', title: 'Marcas na paisagem', description: 'Observe usos e transformações em contextos diferentes.', ids: ['port-gellhorn', 'ambrosia', 'vice-city'] },
];
export const connections = [
  { a: 'jason', b: 'lucia', label: 'Dupla protagonista', spoiler: false },
  { a: 'jason', b: 'cal', label: 'Amizade na apresentação', spoiler: false },
  { a: 'jason', b: 'brian', label: 'Relação de trabalho nos Keys', spoiler: true },
  { a: 'boobie', b: 'drequan', label: 'Parceria ligada à música', spoiler: false },
  { a: 'drequan', b: 'real-dimez', label: 'Conexão com Only Raw Records', spoiler: false },
];
export const characterRoles: Record<string, string> = {
  jason: 'Protagonista', lucia: 'Protagonista', cal: 'Círculo de Jason', brian: 'Círculo de Jason',
  boobie: 'Cena de negócios e música', drequan: 'Cena musical', 'real-dimez': 'Dupla musical', raul: 'Perfil ligado a assaltos',
};
export const challenges = [
  { id: 'three-frames', title: 'Um lugar, três olhares', category: 'Fotografia', description: 'Observe o mesmo lugar em plano aberto, médio e detalhe.', steps: ['Escolha uma paisagem que você consiga observar com calma.', 'Registre o que muda em cada enquadramento.', 'Escreva qual deles conta melhor a sua impressão.'], guide: 'foto-estudo' },
  { id: 'sound', title: 'Diário de escuta', category: 'Observação', description: 'Anote três camadas de áudio que você percebeu em uma sessão.', steps: ['Identifique o que conseguiu ouvir.', 'Separe som ambiente, fala e música quando for possível.', 'Descreva como uma camada mudou a sua percepção.'], guide: 'radio-podcasts' },
  { id: 'contrast', title: 'Duas paisagens, uma pergunta', category: 'Exploração', description: 'Compare dois lugares com o mesmo critério de observação.', steps: ['Escolha duas regiões no comparador.', 'Observe cor, escala ou vegetação nos dois contextos.', 'Guarde uma semelhança e uma diferença.'], guide: 'atlas-observacao' },
  { id: 'return', title: 'Uma boa próxima sessão', category: 'Caderno', description: 'Deixe três linhas para seu eu do futuro.', steps: ['Escreva onde parou.', 'Escolha o que gostaria de retomar.', 'Registre uma pergunta que ficou aberta.'], guide: 'retomada' },
  { id: 'reading', title: 'A leitura vem primeiro', category: 'Conforto', description: 'Teste a leitura na distância em que você realmente joga.', steps: ['Abra o guia de texto e legendas.', 'Compare uma opção disponível por vez.', 'Anote o ajuste que prefere e por quê.'], guide: 'texto-legendas' },
  { id: 'evidence', title: 'Vi ou interpretei?', category: 'Observação', description: 'Separe um sinal concreto de uma conclusão pessoal.', steps: ['Registre algo que observou.', 'Escreva uma interpretação separadamente.', 'Confira se deixou claro qual parte é hipótese.'], guide: 'checagem-rumores' },
  { id: 'light', title: 'A luz organiza a cena', category: 'Fotografia', description: 'Observe como um contraste direciona seu olhar.', steps: ['Escolha um enquadramento.', 'Identifique a região mais clara ou mais escura.', 'Anote o que chamou sua atenção primeiro.'], guide: 'foto' },
  { id: 'names', title: 'Rostos e conexões', category: 'Conhecimento', description: 'Use o laboratório para reconhecer um grupo de personagens.', steps: ['Escolha um perfil no painel de conexões.', 'Leia as relações de apresentação disponíveis.', 'Registre uma dúvida sem buscar desfechos da história.'], guide: 'lucia' },
  { id: 'short', title: 'Uma intenção em meia hora', category: 'Planejamento', description: 'Planeje menos e deixe espaço para o inesperado.', steps: ['Leia o roteiro de 30 minutos.', 'Escolha apenas uma intenção.', 'Ao terminar, escreva uma descoberta e um próximo passo.'], guide: 'sessao-30' },
];
