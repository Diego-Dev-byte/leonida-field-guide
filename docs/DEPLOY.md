# Publicar Leonida gratuitamente: Render + Supabase

O projeto mantém React/TypeScript e Java 21 em diretórios separados. Na hospedagem, o Java também serve os arquivos compilados do React. O endereço do site e `/api` compartilham a mesma origem, preservando os cookies de login sem abrir CORS.

## O que já está preparado

- `Dockerfile`: compila/testa Java, exporta catálogo/quiz, testa/compila React e gera uma imagem com JRE 21, executada sem usuário root.
- `render.yaml`: um Web Service Docker no plano **free**, com health check e campos de conexão solicitados no painel. Não cria banco pago ou disco pago no Render.
- `PostgresCommunityRepository`: contas, publicações, comentários e curtidas em tabelas relacionais do schema privado `leonida_private`. Prepared statements, transações e revisão impedem SQL injection e sobrescrita silenciosa por instância desatualizada. Escritas incrementais não regravam o mural inteiro.
- Migração inicial em `backend/src/main/resources/db/community.sql`, aplicada pelo Java durante a inicialização. Tabelas privadas com RLS; nenhuma chave Supabase ou senha de banco vai para o React.
- `APP_ENV=production` exige PostgreSQL: banco ausente não provoca fallback para arquivo descartável. TLS do banco exige `verify-full`; cookies de sessão sempre recebem Secure em produção.
- Arquivo local permanece disponível para desenvolvimento, sem mudar os dados antigos. `CommunityRepository` é o contrato comum das duas implementações.
- `.github/workflows/ci.yml`: catálogo, comunidade, servidor estático, PostgreSQL 17, importação, frontend e build da imagem.

## 1. Código no GitHub

Crie um repositório, preferencialmente privado, e envie os arquivos deste projeto. Não inclua `backend/data`, `backend/build`, `backend/lib`, `backend/target`, `node_modules`, `.env`, certificados privados ou credenciais; essas pastas/arquivos estão no `.gitignore` e no `.dockerignore`.

Se estiver usando Git local, na raiz do projeto e com o repositório remoto correto já criado:

```powershell
git init -b main
git add .
git commit -m "Prepara Leonida para Render e PostgreSQL"
git remote add origin https://github.com/SEU_USUARIO/leonida-field-guide.git
git push -u origin main
```

Não execute `remote add` novamente se já existir `origin`. O Render precisa de acesso ao repositório privado pelo GitHub. O workflow deverá concluir antes da publicação; ele não depende de credenciais de produção.

## 2. Banco gratuito no Supabase

Na organização escolhida, crie um projeto do plano **Free**, em uma região próxima da hospedagem. Guarde a senha do banco em um gerenciador ou configure uma credencial exclusiva para a aplicação; não a coloque em arquivos versionados.

Em **Connect**, selecione **Session pooler**, porta **5432**, compatível com IPv4. A conexão direta pode exigir IPv6; o pooler evita essa dependência. Use os valores exibidos no seu projeto, sem adivinhar região ou hostname.

Configuração para o Render:

| Variável | Valor |
| --- | --- |
| `JDBC_DATABASE_URL` | `jdbc:postgresql://HOST_DO_SESSION_POOLER:5432/postgres` |
| `DATABASE_USER` | Usuário indicado pelo pooler, geralmente `postgres.REFERENCIA_DO_PROJETO` |
| `DATABASE_PASSWORD` | Senha da credencial do banco; campo secreto no Render |
| `DATABASE_SSL_MODE` | `verify-full` |
| `DATABASE_SSL_ROOT_CERT` | `/app/classes/certs/supabase-ca.crt` (já incluído na imagem) |

A URL JDBC **não inclui usuário, senha ou parâmetros**. Isso permite senhas com caracteres especiais sem codificá-las dentro de uma URL e evita vazamentos em logs. A imagem inclui a CA pública oficial do Supabase, necessária para validar o pooler com `verify-full`; origem, validade e fingerprint ficam em `backend/src/main/resources/certs/README.txt`. Esse arquivo não contém chave privada e não altera a truststore do sistema. Se a autoridade do projeto mudar, substitua a CA pelo certificado fornecido no painel e confira sua fingerprint. Não desative a verificação TLS. Para outro provedor que use autoridades públicas do Java, deixe `DATABASE_SSL_ROOT_CERT` vazio.

O Java usa a credencial de banco como proprietária das tabelas que ele cria no schema privado. Ao usar um papel dedicado em vez de `postgres`, conceda acesso apenas a esse schema e permissão para aplicar sua migração. O schema não deve ser adicionado aos schemas expostos pela Data API do Supabase.

O Supabase Auth não é usado: cadastro e login continuam no Java, preservando contas e hashes existentes.

## 3. Publicação no Render

1. Acesse o Render e conecte o GitHub.
2. Escolha **New > Blueprint** e o repositório do Leonida.
3. O Render lê `render.yaml`. Confira **um Web Service Docker no plano Free**, sem serviços ou discos adicionais pagos.
4. Preencha as três variáveis de conexão solicitadas. Os demais valores já estão no Blueprint.
5. Inicie o deploy. O primeiro build baixa as imagens e dependências, executa os testes e compila o site.
6. Aguarde o estado de serviço ativo e abra o endereço `https://...onrender.com` retornado pelo Render. O endereço exato é definido pela plataforma.

O Docker usa `PORT` do Render e escuta em `0.0.0.0`. `STATIC_DIR=/app/public` aponta para o build do React. `TRUST_PROXY=true` só deve ser usado atrás do proxy de confiança do Render: o limite de autenticação usa o último IP acrescentado em `X-Forwarded-For`. A configuração local padrão não confia nesse cabeçalho.

Não há necessidade de domínio pago. Preserve a configuração Free ao atualizar o Blueprint. Planos e cotas podem mudar; confira o custo exibido nos painéis antes de criar serviços.

## 4. Conferir a publicação

```powershell
powershell -ExecutionPolicy Bypass -File scripts/smoke-deploy.ps1 -BaseUrl https://SEU_SITE.onrender.com
```

Esse teste somente lê: confere HTML, API com `storage: postgresql`, mural JSON e catálogo com proteção de spoilers. Ele não cria usuários nem publicações no banco público. O health confirma o processo e o tipo de repositório; a consulta ao mural confirma acesso atual ao banco.

No navegador, confira cadastro, login, publicação, comentário, curtida, logout e proteção de spoilers. Reinicie/republique o serviço e confirme que as contribuições continuam aparecendo. Sessões ficam em memória e são encerradas ao reiniciar: entre novamente com a mesma conta.

## Dados anteriores e importação

O arquivo local da comunidade não é enviado automaticamente para nenhuma nuvem. Se já houver contas/publicações reais em `backend/data/community.bin`, preserve uma cópia privada e importe apenas depois de configurar o banco de destino:

```powershell
npm.cmd run setup:postgres
# Configure JDBC_DATABASE_URL, DATABASE_USER e DATABASE_PASSWORD no ambiente deste terminal.
powershell -ExecutionPolicy Bypass -File scripts/import-community.ps1 -Snapshot backend/data/community.bin
```

A importação exige PostgreSQL **vazio** e grava em uma transação. Preserva IDs, autores, hashes das senhas, textos, spoilers, curtidas e comentários; não altera o arquivo original. Recusa destino já populado em vez de sobrescrever registros. Prefira importar antes de abrir o site ao público; sessões antigas não são transportadas.

O **caderno pessoal** continua no localStorage de cada origem. Para levá-lo de `127.0.0.1:5174` ao site hospedado, exporte a cópia no caderno local e importe no caderno do endereço novo. Mudar o domínio não transfere automaticamente favoritos, notas ou roteiros.

## Testes locais

```powershell
npm.cmd test
npm.cmd run setup:postgres
```

O primeiro comando continua funcionando sem banco ou Maven instalado. O segundo baixa o único driver JDBC e confere o SHA-256 fixado. Os scripts PowerShell mantêm o JDK sem dependências para o modo arquivo; Maven é usado no build Docker para resolver o driver.

Para a suíte PostgreSQL, prepare um banco **descartável e vazio** chamado `leonida_test`, configure a conexão no ambiente, `APP_ENV=test`, `DATABASE_SSL_MODE=disable` apenas para loopback de teste e `LEONIDA_TEST_POSTGRES=true`. Então execute `npm.cmd run test:postgres`. Nunca aponte esses testes para o banco hospedado; eles criam registros de ensaio. O CI já fornece esse ambiente isolado.

## Limites gratuitos e desta entrega

O Render Free suspende serviços sem tráfego após 15 minutos; o retorno pode demorar cerca de um minuto. Seu filesystem é temporário, motivo para o PostgreSQL externo. O Supabase Free tem cotas e pode pausar projetos após sete dias de baixa atividade. Esta preparação não usa Render Postgres gratuito, que expira após 30 dias.

O mural mantém limites de 10 mil contas, 10 mil publicações e 200 comentários por publicação. O snapshot de leitura ainda carrega a comunidade em memória; a persistência SQL incremental protege as gravações, mas paginação e consultas por demanda serão necessárias para comunidades maiores. Use uma instância web: sessões e limites de autenticação permanecem em memória e não são distribuídos entre servidores.

Não há mensagens privadas, upload de fotos, recuperação de senha, denúncias ou painel de moderação. A configuração permite começar o projeto acadêmico em uma hospedagem gratuita; operação pública contínua exige acompanhar cotas, moderação e backups privados do banco.

## Referências verificadas

- [Render: Blueprint YAML](https://render.com/docs/blueprint-spec)
- [Render: Web Services e bind de porta](https://render.com/docs/web-services)
- [Render: limitações do plano gratuito](https://render.com/docs/free)
- [Supabase: conexão PostgreSQL e pooler](https://supabase.com/docs/guides/database/connecting-to-postgres)
- [Supabase: limites do banco gratuito](https://supabase.com/kb/faqs/platform/database-only-cost)
- [Driver pgJDBC: download](https://jdbc.postgresql.org/download/) e [TLS](https://jdbc.postgresql.org/documentation/ssl/)
