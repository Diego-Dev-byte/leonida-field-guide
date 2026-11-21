# Validação da versão 2

Executada em 21/11/2026, no Windows, com Node 24.16.0 e JDK 21.0.10. Projeto local na porta 5174; API na 8080.

| Verificação | Resultado |
| --- | --- |
| Java: catálogo, busca integral, categorias, spoilers, composição, polimorfismo, JSON e quiz | 47 verificações passaram |
| Vitest: busca, migração, cópias, mesclagem, reordenação, roteamento, planejamento e integridade dos snapshots | 26 testes passaram |
| HTTP real: catálogo, artigos em seções, perguntas sem gabarito, avaliação, temas e erros 400/404/405 | 19 verificações passaram |
| TypeScript e build Vite | Passaram |
| Instalação da dependência de tipos Node | Nenhuma vulnerabilidade reportada pelo npm |
| Catálogo exportado do Java | 37 verbetes únicos, 18 artigos aprofundados, oito perfis, seis regiões |
| Quiz exportado do Java | 12 perguntas com alternativas e verbetes relacionados válidos |

## Fluxos conferidos no navegador

- Home, comparador, caderno, leitor e atlas observados em desktop e/ou viewport móvel de 390 × 844.
- Menu móvel navega entre áreas. Leitor e atlas sem largura de documento excedendo a viewport observada.
- Busca `movimento câmera` encontra um termo de seção e outro de título no mesmo artigo.
- Leitor mostra seções, sumário, fonte e leituras relacionadas. Marcação de leitura e favorito atualiza os controles.
- Nota vinculada a artigo é registrada. Nota livre, título, corpo e região persistem após recarregar.
- Sinalizar nota como spoiler a oculta com proteção ativa; liberação explícita permite reencontrá-la. Proteção reativada ao concluir.
- Planejador gera sugestão, aplica ao caderno, permite reordenar e marcar uma visita. O contador reflete a alteração.
- Comparação de regiões apresenta paisagens, perguntas editoriais e estado pessoal de visita.
- Rodada completa do quiz de guias: respostas corretas e incorreta, explicações, avanço, resultado 3/4 e revisão. Resultado registrado no caderno.
- Importação por texto: JSON de demonstração analisado, prévia exibida e mesclagem concluída; nota importada aparece junto das duas existentes e a proteção de spoilers permanece ativa.

## Verificações automatizadas de dados

Os testes de migração preservam favoritos, visitas e checklist da primeira versão. A importação rejeita aplicativo/versão incompatível, JSON inválido, dados de quiz impossíveis, notas repetidas, corpo acima do limite e cópias acima de 8 MB em UTF-8. Uma cópia com 200 notas de 8000 caracteres é reimportável. A mesclagem preserva nota recente, não muda o roteiro existente e recusa exceder 200 notas sem descartar registros silenciosamente.

Os testes também verificam que todas as imagens referenciadas existem, os verbetes relacionados são válidos e cada questão aponta para um verbete existente. Não há gabarito no GET online de perguntas; o snapshot local inclui respostas para uso educativo em contingência.

## Limites da validação

O seletor de arquivos da ferramenta de automação falhou; a importação por arquivo não recebeu confirmação de ponta a ponta no navegador. A importação por JSON colado foi confirmada pela interface; ambos os caminhos usam o mesmo parser e a mesma função de mesclagem testados. A exportação de JSON foi validada por testes de ida e volta; o download nativo não foi confirmado pela automação nesta revisão.

Não foram testados aparelhos físicos, Safari, leitor de tela real ou implantação pública. A falha de conexão da API havia sido conferida na primeira versão; nesta revisão há também validação do contrato de snapshots e proteção contra uso de API antiga. Na versão 2 original não existiam contas (a comunidade posterior acrescenta autenticação, descrita abaixo). Continua sem sincronização com console ou banco relacional. O atlas é ilustrativo e os desafios são editoriais.

O navegador de teste contém dados claramente identificados como demonstração: roteiro com Grassrivers/Vice City, três notas, uma visita, uma leitura marcada, favoritos e uma rodada de quiz. Esses dados são locais ao perfil/origem do navegador de teste.

## Comunidade — 21/11/2026

- `npm.cmd test`: 47 verificações Java do catálogo/quiz, **42 verificações HTTP/persistência da comunidade**, 31 testes Vitest e build TypeScript/Vite.
- `npm.cmd run test:api`: 19 verificações do catálogo/quiz passaram com a API definitiva; a leitura do mural pelo proxy em 5174 retornou zero publicações de teste. `npm.cmd run dev` reconheceu e reutilizou os serviços atualizados.
- Teste da comunidade inicia servidor HTTP em porta efêmera, duas contas e arquivo temporário separado. Confere cadastro, login, cookies, duplicidade, senha incorreta, leitura entre contas, identidade imune ao `authorId` enviado, curtida/descurtida, comentários, restrições de exclusão, spoilers de publicações e comentários, Unicode, limites de texto, logout e tentativa de escrita após sair.
- Reabre o arquivo para conferir persistência de contas/conversas, autenticação após reinício e ausência de senha em texto. Simula destino de gravação inválido e confirma que a conta não fica somente em memória. Verifica limitação de tentativas de autenticação.
- Vitest acrescenta rota da comunidade, filtros combinados e sem acentos, proteção de spoilers sem mutar dados originais, formato da requisição e mensagens de erro. Os testes anteriores de migração e backup continuam passando.
- Navegador: cadastro de dois perfis de teste; publicação pelo primeiro, curtida e comentário pelo segundo; logout; publicação marcada com spoiler ausente sob proteção e visível após liberação explícita. Proteção reativada ao concluir.
- Interface conferida em desktop e viewport de 390 × 844: navegação móvel, formulário e conversa legíveis, largura do documento sem exceder a viewport. Prévias em `preview-comunidade.jpg` e `preview-comunidade-mobile.jpg` contêm apenas relatos de teste.
- Dados do ensaio visual foram direcionados para `backend/build/community-preview.bin`, separados do arquivo definitivo em `backend/data/community.bin`. Nenhuma contribuição fictícia foi incluída no mural definitivo.

Não houve publicação pública, teste em aparelho físico, ensaio de carga, avaliação com leitor de tela real ou teste em múltiplos processos. O arquivo de persistência exige uma única instância Java. A validação automatizada de recarga usa uma nova instância do serviço sobre o mesmo arquivo, sem reutilizar sessões. Não há recuperação de senha, upload, mensagens privadas ou painel de moderação.

## Preparação Render + PostgreSQL — 21/11/2026

- `npm.cmd test`: 47 verificações do catálogo/quiz, 42 HTTP/persistência local, 19 de configuração/servidor estático/cookies, 31 testes Vitest e build TypeScript/Vite passaram.
- PostgreSQL real em cluster portátil isolado UTF-8: as mesmas 42 verificações HTTP da comunidade passaram usando JDBC. Mais 7 verificações conferiram conflito entre repositórios com revisões diferentes, rollback por violação de unicidade, gravação conjunta de post/comentário/curtida, cascata e RLS.
- Migração arquivo → PostgreSQL: 5 verificações passaram, preservando contas, publicação e senha; reimportação em destino não vazio foi recusada, sem mudar a origem ou o banco.
- Teste do processo completo: React de produção servido pelo Java, health com `storage: postgresql`, mural e catálogo no mesmo endereço; publicação com Unicode persistiu após encerrar e iniciar um novo processo Java sobre o mesmo banco.
- Maven 3.9.11 portátil compilou o projeto e resolveu o driver pgJDBC 42.7.14. O instalador local confirmou SHA-256 fixado. A imagem usa Maven 3.9, JDK/JRE 21 e Node 24.
- Sem alteração da chave de preferências, catálogo, quiz ou dados pessoais existentes. Os ensaios não usam os dados do mural definitivo.

O Docker Desktop instalado informou ausência de virtualização e não iniciou o engine. O build de imagem não foi executado nesta máquina; há uma etapa específica no CI para verificá-lo em Linux. Isso não impediu testes reais do PostgreSQL, Maven, Java ou frontend. Conexão TLS ao Supabase e build/execução no Render precisam de validação no serviço hospedado. Os testes locais de banco usam TLS desativado apenas em loopback descartável; produção rejeita essa configuração.
