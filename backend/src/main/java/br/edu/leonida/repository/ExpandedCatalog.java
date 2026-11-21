package br.edu.leonida.repository;

import br.edu.leonida.model.*;
import java.util.List;

/** Textos editoriais originais; afirmações sobre o jogo têm referência explícita. */
public final class ExpandedCatalog {
    private static final String SETTINGS = "https://support.rockstargames.com/articles/4jUHNdP22SmaKSF8DWqhXC/how-to-change-grand-theft-auto-vi-settings";
    private static final String WORLD = "https://blog.playstation.com/2026/11/18/grand-theft-auto-vi-launches-tomorrow-november-19/";
    private static final String OFFICIAL = "https://www.rockstargames.com/VI";
    private ExpandedCatalog() { }

    private static ArticleSection section(String title, String paragraph, String... bullets) {
        return new ArticleSection(title, List.of(paragraph), List.of(bullets));
    }
    private static ArticleEntry article(String id, String title, String description, String image,
                                         List<String> tags, List<String> related, boolean editorial,
                                         String source, String intro, ArticleSection... sections) {
        return new ArticleEntry(id, title, editorial ? "Método Leonida · coloque em prática" : "Informação verificada · aplique do seu jeito",
            description, image, Category.DICAS, List.of(intro), List.of(sections), tags, related,
            3, editorial, source, editorial ? "Referência de contexto · Rockstar Games" : "Consultar documentação oficial");
    }
    public static List<WikiEntry> entries() {
        return List.of(
            new CharacterEntry("cal", "Cal Hampton", "O círculo de Jason", "Um rosto para reconhecer na apresentação do universo de GTA VI.", "jason.jpg", false,
                List.of("Cal Hampton é amigo de Jason.", "Leitura editorial: personagens secundários ajudam a perceber como o mundo reage aos protagonistas. No laboratório, selecione Cal para encontrar suas conexões de apresentação, sem antecipar o desenrolar da campanha.", "No seu caderno, registre a primeira impressão e volte a ela depois. Separe o que você observou do que apenas imagina; uma interpretação não precisa virar um fato da wiki.")),
            new CharacterEntry("boobie", "Boobie Ike", "Negócios e música", "Uma das figuras apresentadas no círculo musical de Vice City.", "vice-city.jpg", false,
                List.of("Boobie Ike tem negócios ligados à cena musical de Vice City.", "Leitura editorial: observe como música, lugares e personagens ajudam a contar uma história sem depender apenas dos diálogos centrais. O mapa de conexões reúne relações de apresentação e não promete alianças, escolhas ou finais.", "Use uma nota pessoal para guardar perguntas sobre o personagem. Você pode sinalizar a nota como spoiler, mantendo a sua própria coleção confortável para consultar durante a campanha.")),
            new CharacterEntry("drequan", "Dre’Quan Priest", "O caminho até o estúdio", "Outro nome para acompanhar na cena musical apresentada pela Rockstar.", "vice-city.jpg", false,
                List.of("Dre’Quan está ligado à Only Raw Records.", "Leitura editorial: acompanhe as referências que reaparecem entre pessoas e lugares. Uma marca, uma música ou um espaço pode ajudar a reconhecer um grupo de personagens; isso não confirma como a trama vai usar cada elemento.", "Conecte este perfil aos de Boobie e Real Dimez usando o laboratório. Depois, volte à fonte oficial se quiser ler o contexto de apresentação completo.")),
            new CharacterEntry("real-dimez", "Real Dimez", "Duas vozes, uma identidade", "Conheça o nome da dupla na apresentação oficial de GTA VI.", "hero.jpg", false,
                List.of("Bae-Luxe e Roxy formam a Real Dimez.", "Leitura editorial: nomes de palco e nomes de personagens nem sempre são a mesma coisa. Registrar os dois no caderno ajuda a evitar confusão quando você encontra menções em momentos diferentes.", "Este perfil não atribui músicas, missões ou recompensas à dupla. As conexões exibidas no laboratório se limitam ao material oficial de apresentação.")),
            new CharacterEntry("raul", "Raul Bautista", "Experiência e risco", "Um dos personagens revelados na apresentação do jogo.", "hero.jpg", false,
                List.of("Raul Bautista é apresentado como assaltante de bancos.", "Leitura editorial: uma ocupação na apresentação do personagem não confirma missões específicas, participação em uma equipe ou resultados de um assalto. Evite transformar expectativa em instrução de gameplay.", "Anote suas hipóteses no caderno e sinalize o que for spoiler. A wiki mantém esse espaço de interpretação separado dos guias com documentação oficial.")),

            article("texto-legendas", "Texto e legendas que você consegue ler", "Onde procurar ajustes de leitura e como testar uma configuração confortável.", "lucia.jpg",
                List.of("acessibilidade", "legendas", "interface", "texto"), List.of("camera-conforto", "idiomas", "primeiros-passos"), false, SETTINGS,
                "Antes de mudar sua forma de jogar, faça a interface trabalhar a seu favor. Um ajuste útil é aquele que funciona na distância em que você realmente joga.",
                section("Onde procurar", "Abra Pause Menu → Settings → UI. A documentação lista ajustes de escala, leitura, legendas e captions nessa categoria."),
                section("Um teste de leitura de verdade", "Método editorial: teste do seu assento habitual, não colado à tela. Compare uma configuração por vez e registre no caderno a que funcionou.", "Leia um trecho sem inclinar o corpo para a frente.", "Observe texto sobre fundos claros e escuros.", "Confirme se consegue acompanhar a leitura sem perder a ação."),
                section("Leve sua preferência para a próxima sessão", "Registre o nome da opção e o valor escolhido. Evite apenas escrever que ficou melhor: uma anotação reproduzível torna o ajuste fácil de reencontrar.")),

            article("camera-conforto", "Conforto de câmera: ajuste com método", "Uma rotina curta para comparar opções sem mudar tudo ao mesmo tempo.", "vice-city.jpg",
                List.of("câmera", "conforto", "configurações"), List.of("controles", "texto-legendas"), false, SETTINGS,
                "Preferências de câmera são pessoais. A melhor comparação usa uma situação parecida e evita alterar várias opções ao mesmo tempo.",
                section("Onde procurar", "Settings → Camera inclui um grupo Comfort. Consulte as opções disponíveis na sua versão antes de testar."),
                section("Compare sem adivinhar", "Método editorial: escolha uma cena calma e observe um movimento curto. Faça uma alteração, repita e anote o resultado.", "Registre a configuração anterior antes de mudar.", "Compare pelo conforto durante o uso, não só pela aparência.", "Pare o teste se estiver desconfortável e retome em outro momento."),
                section("O que guardar na nota", "Escreva a opção alterada, o valor anterior, o novo valor e o motivo da preferência. Isso evita que um teste vire uma sequência de mudanças sem referência.")),

            article("controles", "Sensibilidade sem chute", "Como encontrar seu ponto de controle e registrar uma configuração reproduzível.", "jason.jpg",
                List.of("sensibilidade", "controle", "inversão", "configurações"), List.of("camera-conforto", "audio-ajustes"), false, SETTINGS,
                "Copiar o número de outra pessoa pode ser um ponto de partida, mas não substitui um teste com seu controle e sua distância de tela.",
                section("Encontre a categoria correta", "Control Scheme reúne layouts por atividade. Em Controller ficam ajustes como sensibilidade e inversão."),
                section("Use uma referência", "Método editorial: teste um movimento curto e outro mais amplo. Alterações pequenas e comparáveis ajudam a identificar se você está passando do ponto ou demorando a alcançar o enquadramento desejado.", "Mude apenas um ajuste por rodada.", "Anote o valor original.", "Faça uma pausa antes de concluir que precisa mudar outra vez."),
                section("Mantenha um registro útil", "No caderno, descreva o problema que queria resolver, além do número escolhido. Configurações são meios para uma experiência melhor, não uma competição por valores mais extremos.")),

            article("audio-ajustes", "Ouça o que importa para você", "Separe documentação de áudio e um método pessoal para equilibrar a escuta.", "keys.jpg",
                List.of("áudio", "volume", "narração", "configurações"), List.of("radio-podcasts", "ps5-imersao"), false, SETTINGS,
                "Um áudio confortável é parte do seu ritmo de jogo. Teste no equipamento que usa normalmente e em um volume que não exija esforço.",
                section("Onde procurar", "Settings → Audio reúne Setup, Volume e Narration. A documentação não detalha aqui a cobertura de cada recurso de narração."),
                section("Crie sua referência", "Método editorial: compare fala, ambiente e música em uma mesma sessão. Se uma camada esconder outra, altere uma opção de volume disponível por vez.", "Teste com seus fones ou caixas habituais.", "Confira se entende falas sem aumentar todo o volume.", "Anote suas preferências para repetir o ajuste."),
                section("Precisa recomeçar os ajustes?", "A documentação apresenta Restore All e Restore Default para restauração. Antes de usar, confirme no próprio jogo o alcance da ação e registre os valores que gostaria de preservar.")),

            article("instalacao", "Espaço antes de instalar", "Um checklist de instalação que começa antes do download.", "hero.jpg",
                List.of("instalação", "armazenamento", "download"), List.of("download-problemas", "ativacao"), false,
                "https://support.rockstargames.com/articles/M6h7B5fJZMwG1dnzQkt4Z/grand-theft-auto-vi-installation-requirements",
                "Separar preparação, download e diagnóstico ajuda a saber onde um problema começou. Não faça várias mudanças ao mesmo tempo sem guardar uma referência.",
                section("O dado confirmado", "A Rockstar informa necessidade de até 212 GB, conforme o aparelho. Esse valor não deve ser interpretado como tamanho universal de download."),
                section("Antes de começar", "Checklist editorial: confira a tela de armazenamento e o espaço que a própria plataforma solicita naquele momento.", "Verifique a unidade de destino.", "Consulte o espaço livre exibido pelo console.", "Planeje o download em um horário conveniente.", "Guarde qualquer código de erro antes de tentar novamente."),
                section("Evite soluções sem diagnóstico", "Apagar arquivos por tentativa pode criar mais trabalho. Primeiro identifique a mensagem mostrada pela plataforma e consulte o suporte correspondente.")),

            article("download-problemas", "O jogo não baixa? Organize o diagnóstico", "Reúna sinais úteis antes de repetir tentativas ou procurar uma solução.", "hero.jpg",
                List.of("download", "suporte", "instalação"), List.of("instalacao", "erros-console", "ativacao"), false,
                "https://www.playstation.com/en-us/support/games/gta-vi-support/",
                "Este guia ajuda a organizar informações para o suporte. Ele não substitui as instruções específicas que aparecerem no seu console.",
                section("A orientação oficial no PlayStation", "O suporte recomenda conferir armazenamento, software do sistema e a conta usada na compra quando há problemas de download."),
                section("Monte um relato objetivo", "Método editorial: uma mensagem de suporte útil explica o que aconteceu, em que momento e o que você já verificou.", "Informe sua plataforma e a etapa em que parou.", "Copie o código de erro exatamente.", "Registre se o problema acontece sempre ou de forma intermitente.", "Não publique dados de conta, códigos de ativação ou comprovantes com informações pessoais."),
                section("Faça uma mudança por vez", "Depois de seguir uma orientação oficial, repita o teste e anote o resultado. Isso evita atribuir a melhora a uma ação diferente da que realmente resolveu o problema.")),

            article("erros-console", "Do código de erro ao próximo passo", "Transforme uma mensagem solta em um diagnóstico que dá para acompanhar.", "jason.jpg",
                List.of("erro", "suporte", "diagnóstico"), List.of("download-problemas", "ativacao"), false,
                "https://support.rockstargames.com/articles/28kSeQ3zMV0PtXdGOoD8Jo/grand-theft-auto-vi-error-troubleshooting",
                "Mensagens parecidas podem ter causas diferentes. Comece pelo código e pelo contexto, em vez de assumir que qualquer vídeo sobre travamento serve para o seu caso.",
                section("O caminho indicado pela Rockstar", "Para erros de console, a orientação é consultar o código no suporte da plataforma correspondente."),
                section("Uma ficha simples de investigação", "Modelo editorial: preencha uma nota no caderno para não repetir tentativas sem lembrar do resultado.", "Código completo e texto da mensagem.", "Data, plataforma e etapa da ação.", "O que aconteceu imediatamente antes.", "Orientação oficial seguida e resultado observado."),
                section("Compartilhe somente o necessário", "Se procurar ajuda pública, descreva o erro sem expor login, tokens, códigos de produto ou dados de pagamento. Informações suficientes para diagnosticar não precisam incluir acesso à sua conta.")),

            article("ativacao", "Ativação não é instalação", "Entenda em qual etapa você precisa de ajuda antes de abrir um chamado.", "hero.jpg",
                List.of("ativação", "código", "compra", "suporte"), List.of("instalacao", "download-problemas"), false,
                "https://support.rockstargames.com/articles/5gwDh0peG05GQhMej2ukbY/game-activation-for-grand-theft-auto-vi",
                "Separar acesso ao produto e instalação ajuda a explicar seu problema. Este guia não vende, verifica nem recebe códigos de jogo.",
                section("A referência oficial", "A Rockstar direciona questões de ativação a PlayStation ou Xbox, incluindo presentes e embalagens com código."),
                section("Prepare as informações certas", "Checklist editorial: identifique o tipo de compra antes de procurar suporte.", "Compra digital na loja da plataforma.", "Presente ou código recebido.", "Embalagem com instruções de resgate.", "Mensagem exata exibida ao tentar ativar."),
                section("Proteja seu código", "Nunca cole o código de ativação no caderno se pretende exportá-lo ou compartilhá-lo. Use uma descrição do problema e guarde informações de compra pelos canais apropriados.")),

            article("idiomas", "Português: texto, voz e legenda", "O que a página de suporte do PlayStation informa e como evitar confusões.", "lucia.jpg",
                List.of("português", "idioma", "legendas", "localização"), List.of("texto-legendas", "audio-ajustes"), false,
                "https://www.playstation.com/en-us/support/games/gta-vi-support/",
                "Quando alguém diz que um jogo tem português, vale perguntar a qual camada se refere: interface, texto, legenda ou voz.",
                section("O que está documentado", "A tabela de suporte do PS5 lista texto em português brasileiro e voz em inglês. Esta referência é específica dessa plataforma."),
                section("Como conferir sem misturar conceitos", "Método editorial: observe o texto que aparece na sua instalação e consulte as opções disponíveis. Não presuma que mudar uma preferência altera todas as camadas.", "Separe idioma do sistema e opções do jogo.", "Teste a leitura em uma situação real.", "Ao pedir ajuda, diga sua plataforma e o que deseja alterar."),
                section("Uma nota útil", "Registre no caderno o que você configurou e o resultado. Um relato específico ajuda muito mais do que apenas escrever que o português não apareceu.")),

            article("radio-podcasts", "Uma sessão para escutar Leonida", "Use áudio como ponto de observação e construa seu próprio diário de descobertas.", "keys.jpg",
                List.of("rádio", "podcasts", "música", "exploração"), List.of("audio-ajustes", "boobie", "drequan", "real-dimez"), false, WORLD,
                "Música, conversas e som ambiente podem mudar a maneira como você percebe uma paisagem. Este roteiro propõe atenção, não uma tarefa obrigatória do jogo.",
                section("O recurso apresentado", "A apresentação oficial descreve rádio e podcasts em veículos e a pé, por fones ligados aos smartphones dos protagonistas."),
                section("Um pequeno experimento editorial", "Escolha uma sessão tranquila e compare como a mesma paisagem parece com diferentes camadas de áudio.", "Anote uma impressão sobre a música.", "Registre algo que notou no ambiente.", "Separe uma fala lembrada de uma interpretação sua."),
                section("Um diário de escuta", "Guarde título ou contexto quando conseguir identificá-lo. Evite preencher lacunas com nomes imaginados: uma anotação incompleta e honesta pode ser retomada depois.")),

            article("ps5-imersao", "Recursos do PS5, sem misturar plataformas", "Uma leitura das tecnologias apresentadas para a versão de PlayStation.", "hero.jpg",
                List.of("PS5", "DualSense", "áudio", "plataformas"), List.of("audio-ajustes", "controles", "plataformas"), false,
                "https://blog.playstation.com/2026/06/24/grand-theft-auto-vi-plays-best-on-ps5-november-19/",
                "Um recurso divulgado para uma plataforma não deve ser automaticamente atribuído às outras. Confira sempre a versão que você está consultando.",
                section("O que a PlayStation apresenta", "A publicação menciona hápticos, gatilhos adaptáveis e alto-falante do DualSense, além de Tempest 3D Audio e SSD."),
                section("Como comparar a sua experiência", "Método editorial: teste com seu próprio equipamento e observe o que melhora o conforto, a percepção ou a preferência pessoal.", "Anote o equipamento usado no teste.", "Não confunda preferência com superioridade universal.", "Consulte a documentação antes de assumir compatibilidade."),
                section("O limite desta ficha", "Esta página organiza o anúncio de recursos; não é benchmark nem comparação de desempenho entre consoles. Não atribuímos taxas de quadros ou resoluções sem medição verificável.")),

            article("sessao-30", "Só tenho 30 minutos. E agora?", "Um plano curto, com começo e fim, para sair da sessão com uma descoberta.", "keys.jpg",
                List.of("roteiro", "tempo", "sessão curta"), List.of("sessao-60", "retomada", "foto"), true, OFFICIAL,
                "Uma sessão curta funciona melhor quando você escolhe uma intenção, em vez de tentar abrir todas as possibilidades ao mesmo tempo. Os tempos abaixo são uma proposta pessoal, não uma duração medida de missões.",
                section("Primeiros cinco minutos", "Retome sua última anotação e escolha uma única pergunta: que lugar quero observar, qual personagem preciso reconhecer ou que ajuste quero testar?", "Escolha uma intenção pequena.", "Confira se o jogo permite a atividade naquele momento."),
                section("Vinte minutos de foco", "Siga a sua intenção sem transformar cada desvio em uma obrigação. Se algo novo aparecer, registre para outra sessão no caderno.", "Use o planejador para separar até três regiões de interesse.", "Anote uma observação concreta.", "Não use este roteiro como previsão de tempo de deslocamento."),
                section("Últimos cinco minutos", "Escreva o que vale retomar e encerre conforme as opções de salvamento disponíveis no jogo. Não prometemos que um ponto específico salva automaticamente.")),

            article("sessao-60", "Uma hora, três formas de explorar", "Escolha entre paisagem, personagens e leitura do mundo sem seguir uma lista infinita.", "vice-city.jpg",
                List.of("roteiro", "tempo", "exploração"), List.of("sessao-30", "atlas-observacao", "retomada"), true, OFFICIAL,
                "O tempo é seu, e o plano pode mudar. Use uma hora como limite pessoal para organizar a experiência, não como promessa de completar uma região.",
                section("Um tema por sessão", "Escolha o que quer observar: ambientes, relações entre personagens ou som. Isso dá um fio condutor aos desvios e facilita lembrar do que chamou sua atenção.", "Paisagem: compare duas impressões visuais.", "Personagens: registre uma relação que reconheceu.", "Som: descreva como o áudio mudou sua percepção."),
                section("Reserve espaço para o inesperado", "Planeje menos do que cabe. Um roteiro que já ocupa todo o tempo não deixa lugar para uma descoberta espontânea. A ordem do planejador é uma lista pessoal, não navegação calculada."),
                section("Feche com uma pergunta", "Uma anotação sobre o que você ainda quer descobrir costuma ser um ponto de retorno melhor do que uma lista longa de tarefas que virou obrigação.")),

            article("atlas-observacao", "Como ler uma região além do marcador", "Um método de observação para transformar passeio em repertório.", "grassrivers.jpg",
                List.of("atlas", "paisagem", "observação", "regiões"), List.of("vice-city", "grassrivers", "mount-kalaga", "foto"), true, WORLD,
                "Um lugar pode ser lembrado pelo que você percebeu, não apenas pelo nome. Este exercício editorial usa perguntas que funcionam mesmo sem conhecer o mapa inteiro.",
                section("Três camadas de leitura", "Observe forma, uso e atmosfera. Forma é o que você vê; uso é o que parece acontecer ali; atmosfera é a impressão que o conjunto provoca.", "Forma: como arquitetura e vegetação ocupam o espaço?", "Uso: quais sinais indicam movimento ou permanência?", "Atmosfera: que sensação você teve, e por quê?"),
                section("Compare sem inventar precisão", "No comparador de regiões, escolha duas ou três paradas e olhe os contrastes. Distâncias, densidade de atividades e tempo de viagem não foram medidos nesta wiki."),
                section("Transforme impressão em registro", "Escreva uma observação e uma interpretação separadas. Por exemplo: vi luzes refletidas na água é diferente de achei o lugar melancólico. As duas têm valor quando ficam identificadas.")),

            article("foto-estudo", "Um lugar, três enquadramentos", "Um exercício de composição para seu diário visual, sem depender de um modo de foto específico.", "vice-city.jpg",
                List.of("fotografia", "composição", "paisagem"), List.of("foto", "atlas-observacao", "sessao-30"), true, OFFICIAL,
                "A mesma paisagem pode contar histórias diferentes conforme o que você decide incluir. Faça este exercício apenas onde e quando conseguir enquadrar com conforto.",
                section("Aberto, médio, detalhe", "Comece mostrando o contexto, depois escolha um elemento que organize a cena e termine num detalhe. Se sua plataforma permitir capturas, compare os resultados; uma observação escrita também funciona.", "Aberto: onde estamos?", "Médio: o que chama a atenção?", "Detalhe: o que quase passou despercebido?"),
                section("A pergunta antes da captura", "Em vez de tirar muitas imagens sem olhar, escolha uma ideia para cada enquadramento: repetição, cor, direção, contraste ou escala. Não existe resposta certa; existe uma escolha que você consegue explicar."),
                section("Uma legenda que ajuda a lembrar", "No caderno, registre a região e o motivo da imagem. Não armazene dados pessoais ou links privados em uma cópia que pretenda compartilhar.")),

            article("retomada", "Volte sem precisar começar de novo", "Um ritual de três linhas para retomar o jogo depois de alguns dias.", "jason.jpg",
                List.of("diário", "progresso", "retomada", "anotações"), List.of("sessao-30", "spoilers"), true, OFFICIAL,
                "Nem toda pausa precisa custar meia hora de tentativa para lembrar o que você estava fazendo. Um registro curto deixa o retorno mais leve.",
                section("As três linhas", "No fim da sessão, escreva onde parou, o que pretendia fazer e qual pergunta ficou aberta. Se a nota revelar história, marque como spoiler.", "Parei em: contexto suficiente para lembrar.", "Quero retomar: uma intenção possível.", "Ficou pendente: uma dúvida ou curiosidade."),
                section("Quando voltar", "Leia a nota antes de abrir uma busca ampla na internet. Se ainda precisar de ajuda, procure o assunto específico; isso reduz o risco de encontrar um resumo da história inteira."),
                section("O que este caderno não faz", "Seu registro não é o save do jogo. Visitas e leitura marcadas aqui são pessoais e ficam neste navegador; use exportação para guardar uma cópia independente.")),

            article("checagem-rumores", "Fato, interpretação ou rumor?", "Uma pequena triagem para não transformar expectativa em informação de wiki.", "hero.jpg",
                List.of("fontes", "rumor", "verificação", "curiosidades"), List.of("fontes-wiki", "spoilers"), true, OFFICIAL,
                "Uma afirmação pode parecer convincente e ainda assim não estar demonstrada. Antes de compartilhar, separe a origem, a observação e a conclusão.",
                section("Três perguntas", "Comece pelo caminho que permitiria outra pessoa conferir a mesma informação.", "Onde apareceu primeiro, com link direto?", "A fonte mostra o fato ou apenas repete outra pessoa?", "O contexto inclui plataforma, versão e limitações?"),
                section("Não force uma conclusão", "Uma cena de apresentação pode confirmar que algo aparece nela; não necessariamente confirma como aquilo funciona em todas as situações. Um relato isolado também não estabelece uma regra universal."),
                section("Use a categoria certa", "Fato verificado precisa de referência. Interpretação deve ser identificada como leitura pessoal. Algo sem evidência suficiente pode permanecer como pergunta no caderno, sem virar verbete de dica.")),

            article("fontes-wiki", "Como esta wiki decide o que publicar", "Entenda o método editorial, as fontes e os limites de cada ferramenta.", "grassrivers.jpg",
                List.of("fontes", "editorial", "método", "comunidade"), List.of("checagem-rumores", "atlas-observacao"), true, OFFICIAL,
                "O valor de uma wiki não está em prometer saber tudo. Está em tornar informação verificável, útil e fácil de relacionar com a sua experiência.",
                section("Dois tipos de conteúdo", "Guias com fonte oficial organizam instruções documentadas. Guias da comunidade apresentam métodos editoriais originais de observação, organização e planejamento; não são missões nem atividades oficiais."),
                section("Ferramentas com limites explícitos", "O atlas é ilustrativo. O planejador monta uma ordem pessoal sem calcular distâncias. O quiz é de conhecimento introdutório. O caderno não sincroniza com saves do console.", "Não publicamos recompensas ou coordenadas inventadas.", "Mantemos links de origem e data da revisão.", "Preferimos uma lacuna identificada a uma certeza sem fonte."),
                section("Seu papel na descoberta", "Use notas para guardar perguntas e observações. Exportações são locais e não enviam seu conteúdo a uma comunidade ou servidor. Um futuro espaço de contribuições precisará de revisão e moderação próprias."))
        );
    }
}
