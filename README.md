# Leonida · GTA VI Field Guide

Wiki independente de GTA VI, em português, criada como projeto acadêmico de Programação Orientada a Objetos. Frontend React + TypeScript; backend Java 21, em diretórios separados.

## Publicar gratuitamente

O projeto está preparado para **Render Free + PostgreSQL do Supabase Free**. O `Dockerfile` gera uma imagem que serve React e API no mesmo endereço; `render.yaml` define o serviço gratuito e solicita as credenciais no painel. A comunidade usa `PostgresCommunityRepository` quando `JDBC_DATABASE_URL` está configurada. Produção exige banco e TLS verificado, sem fallback para arquivos temporários. O desenvolvimento local com arquivo continua funcionando.

Veja o [passo a passo de publicação, variáveis, importação e testes](docs/DEPLOY.md). As configurações foram preparadas; isso por si só não cria contas, projetos ou um endereço público.

## Português e English

O botão de idioma fica logo abaixo do menu. A escolha é guardada separadamente em `leonida.language.v1`; visitantes com navegador em inglês começam em inglês quando ainda não escolheram um idioma. Menus, formulários, ferramentas, quiz e os 37 verbetes têm dicionário local. A busca aceita termos originais e traduzidos. Publicações, nomes de usuários, comentários e notas pessoais permanecem no idioma original.

Os textos da wiki foram traduzidos automaticamente por um modelo local PT→EN e os principais controles receberam revisão editorial. A interface informa essa condição e preserva as fontes e o acesso ao português. Nenhum texto do visitante é enviado para um serviço de tradução. O dicionário em `frontend/src/i18n/en.json` pode ser revisado sem instalar o modelo ou adicionar uma dependência de tradução ao site publicado.

## Executar no Windows

Requisitos: Node.js 22.12+ (ou 24 LTS), npm e JDK 21+. Os scripts procuram o JDK em `JAVA_HOME` e nas pastas convencionais de instalação. No modo local com arquivo não é necessário instalar Maven, Spring ou um banco. O build Docker usa Maven e inclui o driver JDBC PostgreSQL; `npm.cmd run setup:postgres` prepara o driver para uso opcional no Windows.

Na raiz do projeto:

```powershell
npm.cmd --prefix frontend ci
npm.cmd run dev
```

Abra **http://127.0.0.1:5174** e mantenha o terminal aberto. A API fica em **http://127.0.0.1:8080/api/health**. Encerre com `Ctrl+C`; o script encerra somente o processo Java que ele próprio iniciou. Se uma API Leonida saudável já estiver na porta 8080, ela será reutilizada. Para carregar alterações no backend nesse caso, reinicie o processo Java existente. A porta 5174 foi escolhida para evitar conflito com o GTK Estoque na 5173. Se o site e a API já estiverem ativos, repetir o comando apenas informa o endereço.

Se preferir dois terminais:

```powershell
# Terminal 1, na raiz
powershell -ExecutionPolicy Bypass -File scripts/backend.ps1

# Terminal 2, na raiz
npm.cmd --prefix frontend run dev
```

O parâmetro `-ExecutionPolicy Bypass` vale apenas para aquele processo PowerShell; não altera a política global da máquina.

## Comunidade: experiências entre usuários

Abra **http://127.0.0.1:5174/#/community**, também disponível no menu e na página inicial. A comunidade acrescenta:

- Cadastro com nome, usuário único e senha; login e saída da conta.
- Publicações de até 4000 caracteres nos temas Experiências, Dicas, Dúvidas e Fotografia (relatos em texto).
- Comentários de até 1000 caracteres, curtidas/descurtidas, busca por texto ou pessoa e filtro por tema ou publicações próprias.
- Exclusão da própria publicação com confirmação, incluindo sua conversa; cada pessoa também pode excluir seus comentários.
- Proteção de spoilers nas publicações e comentários, na API e na interface.
- Atualização automática do mural a cada 20 segundos enquanto a aba está visível, além do botão de atualização.

O mural é **compartilhado pelo servidor Java**, não pelo localStorage. No modo local, contas e conversas ficam em `backend/data/community.bin`, ignorado pelo Git; o arquivo é gravado com substituição atômica. Não apague essa pasta ao atualizar o código. `LEONIDA_COMMUNITY_FILE` permite selecionar outro arquivo absoluto (por exemplo, nos testes). Use apenas um processo Java por arquivo. Na hospedagem, a conexão configurada ativa PostgreSQL, com tabelas privadas e transações. O caderno pessoal mantém sua chave e seus dados; nada dele é publicado automaticamente.

Senhas usam PBKDF2-HMAC-SHA256, 210 mil iterações e salt aleatório individual. Sessões duram até 24 horas e usam cookie HttpOnly/SameSite=Strict (Secure sob HTTPS); são invalidadas ao reiniciar a API. Há limite de 15 tentativas de autenticação por minuto por endereço remoto. O mural permite leitura sem login e exige sessão para qualquer contribuição. Não há dados de demonstração ou experiências inventadas na instalação normal.

**Execução local:** quem acessa a mesma API vê o mesmo mural. A API continua vinculada a `127.0.0.1` por padrão. Na imagem de hospedagem, Java serve o React e a API em `0.0.0.0` na porta indicada pelo Render, que fornece HTTPS. Ainda não há upload de fotos, mensagens privadas, recuperação de senha, denúncias ou moderação administrativa. Limites desta instalação: 10 mil contas, 10 mil publicações e 200 comentários por publicação; registros não são descartados ao atingir os limites.

Se o Java anterior estiver aberto, reinicie a API para carregar a comunidade. O script de desenvolvimento agora exige `communityVersion: 1` e orienta reiniciar servidores antigos, preservando a versão 2 do contrato do catálogo e do quiz.

## Funcionalidades preservadas da versão 2

- 37 verbetes (36 sem spoilers sinalizados), incluindo 18 artigos em seções, oito perfis e seis regiões aprofundadas.
- Guias sobre configurações, leitura, câmera, controles, áudio, instalação e suporte, com referência oficial. Métodos originais de observação e organização identificados como editoriais.
- Busca no conteúdo completo, seções e tags, com múltiplos termos, filtros de leitura e paginação incremental.
- Página de leitura com sumário, tamanho de texto, favoritos, leitura concluída, anotação vinculada, endereço compartilhável e artigos relacionados.
- Atlas ilustrativo e comparação de até três regiões ou dois personagens.
- Rede interativa de conexões de apresentação, respeitando a preferência de spoilers.
- Planejador por interesse, com sugestões de uma a três intenções e roteiro pessoal de até seis paradas. Permite mudar nome, ordem e visitas. Não calcula navegação, distâncias ou duração do jogo.
- Nove desafios de observação originais e marcos pessoais do caderno.
- Quiz de 12 perguntas em três temas, com ordem variável, avaliação Java, explicação, revisão e histórico local. As leituras de apoio durante a rodada abrem em outra aba.
- Caderno com busca e edição de notas, vínculo com região/verbete, sinalização de spoilers, exportação e importação de cópias JSON com resumo e mesclagem. Também aceita JSON colado.
- Dados antigos da primeira versão preservados por migração aditiva. A importação mantém a proteção de spoilers e o roteiro atual; notas repetidas preservam a edição mais recente.
- Catálogo e quiz de contingência exportados pelo Java. O front reconhece uma API antiga e usa a cópia local com aviso.
- Layout de celular, navegação por teclado, atalho `Ctrl+K`, foco após navegação e preferência de movimento reduzido. O endereço antigo `#/saved` leva aos favoritos do caderno.

O explorador é um **diagrama ilustrativo**, sem coordenadas reais. Os guias de configuração se baseiam nas fontes indicadas; roteiros, perguntas de observação e desafios são propostas próprias do site. Não há missões, colecionáveis ou recompensas inventadas. As anotações não alteram o save do console.

## Estrutura

```text
frontend/
  src/pages/       Home, biblioteca, leitura, atlas, laboratório e caderno
  src/components/  Componentes compartilhados
  src/state/       Estado, persistência e carregamento do catálogo
  src/data/        Critérios editoriais, roteiros e desafios
  public/images/   Imagens oficiais usadas na interface
  public/catalog.json  Snapshot gerado pelo Java
  public/quiz.json     Quiz local gerado pelo Java
backend/
  src/main/java/br/edu/leonida/
    model/         Classe abstrata, subclasses e enum
    repository/    Interface e implementação em memória
    service/       Busca e política de spoilers
    http/          Serialização de resposta JSON
    Main.java      Servidor e rotas HTTP
  src/test/java/   Testes sem bibliotecas externas
scripts/           Execução, exportação e verificações
docs/              Arquitetura, roteiro de POO, fontes e validação
```

## Validar

```powershell
npm.cmd test                 # Java, Vitest e build TypeScript/Vite
npm.cmd run test:api         # API precisa estar em execução
npm.cmd run build           # frontend/dist
```

Para alterar conteúdo, edite `InMemoryEntryRepository.java` ou `ExpandedCatalog.java`. As perguntas ficam em `QuizService.java`. Depois execute:

```powershell
npm.cmd run catalog
```

Reinicie a API para carregar alterações. Não edite os snapshots manualmente: são arquivos derivados. `npm.cmd test` também atualiza os dois snapshots antes dos testes de integridade e do build.

Se houver uma API da versão 1 na porta 8080, encerre o terminal Java anterior antes de executar o comando de desenvolvimento. O script identifica essa situação em vez de reutilizar silenciosamente um catálogo antigo.

## Decisões e limites

O Java usa o servidor HTTP do JDK, para permitir estudar POO e executar o projeto sem ferramentas extras no modo arquivo. O único driver externo em produção é pgJDBC 42.7.14. O catálogo é imutável e fica em memória; a interface `EntryRepository` prepara sua troca futura por persistência SQL. A comunidade já tem o contrato `CommunityRepository`, com implementações em arquivo e PostgreSQL. O caderno continua exclusivamente no navegador e pode ser transferido manualmente por uma cópia exportada.

Limites de dados locais: até 200 notas, 8000 caracteres por nota, 30 resultados recentes de quiz e seis paradas no roteiro. A importação valida o formato e limita arquivos/texto a 8 MB em UTF-8. Uma mesclagem que excederia 200 notas é recusada para não descartar registros silenciosamente.

O modo local continua disponível; a preparação de hospedagem está em `Dockerfile` e `render.yaml`, com instruções em `docs/DEPLOY.md`. A imagem de produção serve React e Java no mesmo domínio com PostgreSQL externo. `vite preview` serve apenas a distribuição estática e usa o snapshot local; o proxy de desenvolvimento não é uma configuração de produção.

Próximas evoluções possíveis: paginação SQL do mural, painel de moderação, mais conteúdo revisado e um mapa baseado em dados geográficos verificados. Elas não estão implementadas nesta versão.

Veja [o roteiro de POO](docs/POO.md), [a arquitetura e a API](docs/ARQUITETURA.md) e [as fontes e os créditos](docs/FONTES.md).
