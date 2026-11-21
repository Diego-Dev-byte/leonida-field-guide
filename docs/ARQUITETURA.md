# Arquitetura e API

```mermaid
flowchart LR
    Usuario[Usuário] --> React[React + TypeScript]
    React -->|GET /api/entries| Proxy[Proxy de desenvolvimento Vite]
    Proxy --> Java[HTTP Java 21]
    Java --> Service[CatalogService]
    Java --> Quiz[QuizService: questões e avaliação]
    Service --> Contract[EntryRepository]
    Contract --> Memory[InMemoryEntryRepository]
    Memory --> Models[WikiEntry e subclasses]
    React --> Local[localStorage: preferências pessoais]
    Models -->|exportação Java| Snapshot[catalog.json]
    Quiz -->|exportação Java| LocalQuiz[quiz.json]
    LocalQuiz -. contingência .-> React
    Snapshot -. contingência .-> React
```

## Contrato HTTP

Todas as respostas são JSON UTF-8. Catálogo e quiz aceitam apenas `GET`; a comunidade também possui operações `POST`. A API escuta em `127.0.0.1` por padrão; ela não é exposta à rede local.

| Rota | Uso |
| --- | --- |
| `/api/health` | Estado, versão 2 e tamanho do catálogo |
| `/api/entries` | Catálogo sem spoilers |
| `/api/entries?q=movimento%20camera` | Busca também em texto, tags e seções; todos os termos devem aparecer |
| `/api/entries?category=LUGARES` | Categoria específica |
| `/api/entries?spoilers=true` | Inclui verbetes sinalizados |
| `/api/entries/vice-city` | Detalhe de um verbete |
| `/api/quiz` | 12 perguntas sem gabarito |
| `/api/quiz?topic=guias` | Filtra `guias`, `regioes` ou `personagens` |
| `/api/quiz/check?id=q-keys&answer=1` | Avalia uma alternativa de índice zero e retorna explicação e verbete relacionado |

Categorias: `PERSONAGENS`, `LUGARES`, `DICAS`, `CURIOSIDADES`. Parâmetros de busca e categoria podem ser combinados. A busca ignora acentos, caixa e espaços nas extremidades.

Status: 200 para sucesso, 400 para parâmetros inválidos, 404 para rota/verbete ausente ou protegido, 405 para método não permitido, 500 para falhas inesperadas. O corpo de erro contém `error`, sem stack trace. O servidor imprime apenas a classe do erro interno em stderr. A variável `PORT` pode mudar a porta do Java; se fizer isso, ajuste também o proxy no Vite.

## Preferências e spoilers

O navegador guarda favoritos, visitas, checklist, leituras, roteiro, notas, desafios, histórico de quiz e preferências na chave `leonida.preferences.v1`. O nome foi mantido para migrar os registros antigos sem perda. Campos novos recebem padrões, valores locais incompatíveis são descartados e listas recebem limites. Falhas de armazenamento exibem aviso. As contas da comunidade são separadas desse caderno local.

A cópia exportada tem `application: leonida-field-guide`, `version: 2` e `preferences`. A importação por arquivo ou texto valida tamanho e estrutura antes da prévia. A mesclagem une marcações, escolhe a nota mais recente pelo identificador e preserva a proteção e a ordem do roteiro atual. Não há envio de notas ao servidor. Até 200 notas, 8000 caracteres por corpo, seis regiões no roteiro e 30 resultados recentes.

A API não entrega verbetes protegidos em consultas padrão. O React aplica também a regra localmente, inclusive ao catálogo de contingência e à coleção. Isso é uma preferência de leitura, não controle de acesso: o usuário pode liberar spoilers, e o snapshot público contém o catálogo completo.

Notas sinalizadas como spoiler e notas vinculadas a verbetes indisponíveis são ocultadas com a proteção ativa. Conexões e comparação de personagens usam somente os perfis visíveis. A API envia `X-Leonida-Version: 2`; se o front encontrar um servidor antigo, recorre ao snapshot em vez de apresentar silenciosamente conteúdo incompleto.

## Organização do frontend e do domínio

`App.tsx` contém o shell e o roteamento por hash. As páginas ficam em `pages`, os controles comuns em `components`, os critérios editoriais em `data` e o estado em `state/LeonidaContext.tsx`. Laboratório e caderno são carregados sob demanda. Isso evita concentrar todos os fluxos em um componente e reduz a carga inicial.

`ArticleEntry` especializa `WikiEntry` e compõe seções imutáveis `ArticleSection`. O método polimórfico `getSearchText()` permite pesquisar os campos específicos sem a busca precisar conhecer cada subtipo. `QuizQuestion` encapsula a validação de alternativas e `QuizService` fornece as questões. O gabarito não vai no GET online de perguntas; a avaliação o retorna junto da explicação. O snapshot de contingência contém respostas, portanto o quiz é educativo, sem pretensão de competição protegida contra consulta do gabarito.

## Build e implantação futura

O build gera `frontend/dist`. Na imagem Docker, `StaticFiles` serve essa distribuição pelo mesmo servidor Java que responde `/api`; o Render termina HTTPS. CORS aberto não foi acrescentado: desenvolvimento usa o proxy do Vite e produção mantém o mesmo domínio. Login e contribuições ficam na comunidade, com arquivo local ou PostgreSQL, sem painel administrativo.

O catálogo continua em memória. A comunidade possui persistência SQL própria; isso não muda o repositório de verbetes. O serializador é específico para saída; não é um parser genérico de JSON.

## Comunidade

`CommunityHttp` traduz HTTP em operações de `CommunityService`, que depende de `CommunityRepository`. A implementação local `CommunityStore` usa records imutáveis (`Account`, `Post`, `Comment`, `State`), cópias defensivas e snapshots binários tipados com `DataInputStream`/`DataOutputStream`; não usa desserialização de objetos Java. Cada alteração é sincronizada e só substitui o estado em memória após salvar o snapshot com troca atômica. Falha de persistência retorna 503 sem confirmar uma alteração não persistida. Arquivo ilegível interrompe a inicialização em vez de apagar contas.

O arquivo padrão é `backend/data/community.bin` relativo à raiz de execução. `LEONIDA_COMMUNITY_FILE` aceita caminho alternativo. Os testes criam arquivos temporários isolados. Não executar dois servidores sobre o mesmo arquivo. A opção PostgreSQL usa transações e revisão; a configuração de hospedagem ainda mantém uma instância, pois sessões e limites são locais ao processo.

| Método e rota (prefixo `/api/community`) | Uso |
| --- | --- |
| `GET /me` | Perfil da sessão ou `null` |
| `POST /register` | `handle`, `name`, `password`; cadastra e inicia sessão |
| `POST /login` | `handle`, `password`; inicia sessão |
| `POST /logout` | Invalida sessão e limpa cookie |
| `GET /posts` | Mural recente sem spoilers |
| `GET /posts?spoilers=true` | Inclui publicações e comentários sinalizados |
| `POST /posts` | `body`, `topic`, `spoiler`; publica como usuário autenticado |
| `POST /posts/{id}/like` | Alterna curtida da conta atual |
| `POST /posts/{id}/comment` | `body`, `spoiler`; comenta |
| `POST /posts/{id}/delete` | Autor exclui publicação e conversa |
| `POST /posts/{id}/delete-comment` | `commentId`; autor exclui comentário |

POST usa `application/x-www-form-urlencoded;charset=UTF-8`, corpo de até 64 KB e cabeçalho `X-Requested-With: Leonida`. Formulários externos não conseguem enviar esse cabeçalho; não há autorização CORS para preflight externo. Identidade vem exclusivamente do cookie, nunca do autor fornecido pelo cliente. Cookies são HttpOnly, SameSite=Strict, escopo `/api/community`, duração máxima de 24 horas e obrigatoriamente Secure com `APP_ENV=production`. Sessões e limite de autenticação ficam em memória e reiniciam com a API. O limite usa o endereço remoto; com `TRUST_PROXY=true` atrás do Render, considera o último IP acrescentado em `X-Forwarded-For`. A configuração local não confia nesse cabeçalho.

Status adicionais: 401 sem sessão/senha incorreta, 403 sem permissão ou cabeçalho de origem, 409 duplicidade/limite, 413 corpo grande, 415 formato inválido e 429 excesso de autenticações. A resposta pública nunca inclui salt, hash ou tokens. Senhas usam PBKDF2-HMAC-SHA256/210000 com salt aleatório de 16 bytes. Limites: usuário 3–24 caracteres `[a-z0-9_]`, nome 2–40, senha 8–128, publicação 1–4000 e comentário 1–1000. O frontend renderiza contribuições como texto React, sem HTML injetado.

`Community.tsx` é carregada sob demanda na rota `#/community`, independente da disponibilidade do catálogo. O mural consulta a API a cada 20 segundos com a aba visível e ignora respostas antigas após mudança na preferência de spoilers. Também filtra spoilers no cliente para ocultar imediatamente conteúdo já carregado. Busca e tema se combinam; a busca ignora acentos/caixa e encontra texto ou autor. Sem API não existe mural fictício nem salvamento local de contribuições. Fotografia é um tema de texto; não há upload.

O health mantém `version: 2` e acrescenta `communityVersion: 1`, sem mudar o contrato já usado pelo catálogo/quiz. O caderno e seus backups continuam locais, sem publicação automática. A comunidade é uma primeira versão acadêmica local, ainda sem recuperação de senha, mensagens privadas ou ferramentas de moderação para operação pública.

## PostgreSQL e hospedagem gratuita

`CommunityRepositories` escolhe `PostgresCommunityRepository` quando existe `JDBC_DATABASE_URL`. `APP_ENV=production` recusa ausência do banco. `DatabaseConfig` recebe URL JDBC sem credenciais e campos separados de usuário/senha; o padrão é TLS `verify-full` com a truststore Java, ou CA fornecida pelo Supabase. Não há fallback de produção para filesystem. O driver pgJDBC 42.7.14 é a única dependência funcional externa; o Java continua sem framework.

O schema `leonida_private` contém `accounts`, `posts`, `comments`, `likes` e `revision`, com índices, integridade referencial, exclusão em cascata e RLS habilitado sem políticas públicas. A credencial Java deve ser proprietária das tabelas e nunca é enviada ao navegador. Migrações iniciais são idempotentes e usam trava transacional durante o startup.

Uma leitura usa transação `REPEATABLE READ` para montar um snapshot coerente. Antes das operações públicas o serviço recarrega o banco. Ao gravar, bloqueia a linha de revisão e compara com a leitura original: revisão diferente causa conflito/503, sem sobrescrever contribuições da outra instância. Escritas inserem/removem somente contas, publicações, comentários e curtidas alterados; não substituem tabelas inteiras. Falha SQL provoca rollback. O snapshot em memória ainda limita a escala de leitura; paginação SQL fica para uma evolução posterior.

`Main --import-community ARQUIVO` importa o arquivo legado em uma transação apenas para um banco vazio, preservando IDs e hashes. A origem não é apagada. Migração e reconexão após reinício são testadas com banco descartável. `Dockerfile` e `render.yaml` empacotam React e Java no mesmo domínio, executando com usuário sem privilégios. A API mantém loopback local por padrão; a imagem usa `BIND_ADDRESS=0.0.0.0` e `PORT` da plataforma.

O health acrescenta `storage: file|postgresql`. Sua resposta confirma o processo e a configuração; a consulta do mural é necessária para testar a disponibilidade atual do banco. A configuração e os limites dos planos gratuitos estão em [DEPLOY.md](DEPLOY.md).

## Internacionalização PT/EN

`i18n/locale.ts` mantém o idioma com `useSyncExternalStore`, seleciona `pt`/`en`, sincroniza abas e ajusta `html.lang`. A preferência usa `leonida.language.v1`, separada do caderno. O padrão acompanha o idioma do navegador apenas até a primeira escolha explícita. A troca não remonta as páginas nem redefine formulários, sessão, rotas, progresso ou spoilers.

O runtime JSX local envolve `react/jsx-runtime` e `react/jsx-dev-runtime`: traduz strings de apresentação, placeholders e rótulos acessíveis na criação dos elementos, sem editar o DOM após o React. Não modifica valores de inputs, callbacks, IDs, nomes de campo ou URLs. `data-no-translate` preserva nomes, relatos, comentários, notas e títulos pessoais. O Vite exclui o runtime local da pré-compilação de dependências para evitar uma cópia separada do estado de idioma no desenvolvimento.

O provider localiza cópias dos verbetes, mantendo IDs, categorias, fontes e regras de spoilers. `searchTerms` guarda o texto original apenas para pesquisa; tags exibidas são traduzidas. O quiz mantém índices e avaliação Java, traduzindo somente a apresentação. Datas usam `en-US` ou `pt-BR`. Confirmações nativas são traduzidas explicitamente.

`en.json` é um dicionário embarcado, gerado uma vez com Argos Translate PT→EN em ambiente local isolado e revisado nos principais controles, nomes e marcadores. A aplicação publicada não usa Argos/Python, não chama tradutores e não transmite contribuições dos visitantes. Texto editorial traduzido automaticamente pode exigir revisão humana; o aviso na interface inglesa e o botão para português preservam acesso ao original.
