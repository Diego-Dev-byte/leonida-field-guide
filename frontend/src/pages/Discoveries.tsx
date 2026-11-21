const comparisons = [
  {
    clue: 'Qual hotel de Miami Beach lembra o Hotel Dixon?',
    answer: 'Hotel Victor, Ocean Drive',
    detail: 'Um jogador comparou o letreiro de neon do Dixon no primeiro trailer com o do Hotel Victor. Abra o mapa e procure a fachada voltada para Ocean Drive.',
    source: 'https://www.reddit.com/r/gta6_official/comments/1xsd2u0/i_matched_every_gta_6_trailer_location_to_the/',
    place: 'Hotel Victor Miami Beach',
  },
  {
    clue: 'Onde uma antiga ponte ferroviária acompanha a rodovia sobre o mar?',
    answer: 'Bahia Honda, Florida Keys',
    detail: 'Joel Franco visitou as Keys para comparar a paisagem com o trailer. Na vista de satélite, procure a estrutura interrompida da antiga ponte ao lado da rodovia atual.',
    source: 'https://rockstarintel.com/fan-visits-gta-6-trailer-locations-in-real-life/',
    place: 'Old Bahia Honda Bridge Florida',
  },
  {
    clue: 'Que porto da Flórida os jogadores associaram aos guindastes de Port Gellhorn?',
    answer: 'Port Tampa Bay',
    detail: 'Jogadores reconheceram semelhanças entre os guindastes de contêineres de Port Gellhorn e o porto de Tampa. No mapa, observe como os terminais acompanham a margem da baía.',
    source: 'https://www.axios.com/local/tampa-bay/2026/11/20/gta-vi-players-spot-sunshine-skyway-bridge-lakeland-s-lake-mirror',
    place: 'Port Tampa Bay Container Terminal',
  },
];

export default function Discoveries() {
  return <section>
    <h1>Curiosidades</h1>
    <p>Reconhece esses lugares? Abra cada pista para descobrir qual ponto da Flórida a comunidade associou ao jogo.</p>
    {comparisons.map(item => <details className="discovery-card" key={item.place}>
      <summary>{item.clue}</summary>
      <h2>{item.answer}</h2>
      <p>{item.detail}</p>
      <a href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(item.place)}>Ver lugar no mapa</a>
      {' · '}<a href={item.source}>Ler a comparação</a>
    </details>)}
  </section>;
}
