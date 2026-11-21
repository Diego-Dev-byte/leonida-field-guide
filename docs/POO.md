# Roteiro para apresentar na cadeira de POO

O problema: uma wiki contém tipos de conteúdo diferentes, com informações comuns e comportamentos específicos. O projeto usa uma classe base para representar o que é comum e subclasses para representar personagens, lugares e guias.

## Classes, objetos e construtores

`WikiEntry` é abstrata. Não faz sentido instanciar um verbete sem tipo. A construção acontece por subclasses, como:

```java
new CharacterEntry("lucia", "Lucia Caminos", "Protagonista", "Um perfil introdutório.",
    "lucia.jpg", false, List.of("Texto do perfil."));
```

O construtor recebe os dados necessários e chama `super(...)` para inicializar o estado comum. `LocationEntry` ainda valida as coordenadas do diagrama; `GuideEntry` valida a categoria e o tempo de leitura. Um objeto inválido não deve ser criado.

## Encapsulamento

Os campos de `WikiEntry` são `private final`; a leitura ocorre por getters e não há setters. `List.copyOf(paragraphs)` impede que uma lista fornecida pelo chamador altere o objeto depois da construção. O repositório também expõe uma lista imutável. Não são apenas palavras-chave: essas escolhas protegem a consistência do catálogo.

## Herança

`CharacterEntry`, `LocationEntry` e `GuideEntry` herdam de `WikiEntry`. Título, identificação e fonte são comuns. Coordenadas e minutos de leitura pertencem somente às especializações correspondentes.

## Abstração e polimorfismo

```java
public abstract String getBadge();
```

Cada subclasse implementa `getBadge()`. O serializador recebe `WikiEntry` e chama `e.getBadge()` sem precisar decidir qual rótulo deve usar. A implementação executada depende do objeto concreto. É polimorfismo em uso real.

## Interface, composição e injeção por construtor

```java
public interface EntryRepository {
    List<WikiEntry> findAll();
    Optional<WikiEntry> findById(String id);
}
```

`CatalogService` recebe um `EntryRepository` no construtor. Ele contém uma referência a esse repositório (composição) e depende do contrato, permitindo trocar `InMemoryEntryRepository` por uma implementação SQL sem reescrever a busca. A injeção é manual, sem framework escondendo o processo.

## Responsabilidades

1. `model`: estado, validações e diferenças entre os tipos.
2. `repository`: acesso ao catálogo.
3. `service`: regras de busca, categoria e proteção de spoilers.
4. `Main`: tradução de HTTP para chamadas ao serviço.
5. `Json`: representação dos objetos na resposta enviada ao React.

React cuida da interação e apresentação. Java não está no projeto como enfeite: o frontend consulta seu catálogo e o snapshot estático é exportado pelos mesmos objetos Java.

## Demonstração sugerida

Abra a wiki, busque `LÚCIA` e explique a normalização de texto. Mostre o construtor de `CharacterEntry`, depois o método polimórfico `getBadge()`. Abra `/api/entries/brian`: com proteção padrão a API responde 404. Abra a mesma rota com `?spoilers=true`: o perfil aparece. Mostre a interface do repositório e explique como ela permitiria adicionar banco. Finalize executando `npm.cmd test`.

Os testes verificam comportamento, imutabilidade e validação de construtores. O catálogo continua em memória; a autenticação adicionada posteriormente pertence à comunidade, descrita abaixo.

## O que a versão 2 acrescentou à demonstração

`ArticleEntry` herda de `WikiEntry` e possui uma lista de `ArticleSection`. É composição em uso: seções fazem parte de um artigo, possuem parágrafos e listas, e protegem essas coleções com cópias imutáveis. O `record` valida o título no construtor compacto.

O serviço de busca agora chama `getSearchText()`. A implementação de `WikiEntry` reúne os campos comuns; a de `ArticleEntry` acrescenta tags e seções. O mesmo serviço encontra palavras em conteúdos de tipos diferentes sem uma sequência de `if` por tipo. Isso reforça a demonstração de polimorfismo.

`QuizQuestion` valida as alternativas na construção e rejeita um índice de resposta inválido no método `isCorrect()`. `QuizService` organiza as questões e filtra temas; a camada HTTP apenas traduz os parâmetros para essas operações. Os testes incluem respostas corretas/incorretas, tema inválido, imutabilidade e ausência de gabarito na listagem online.

Para apresentar: abra o guia de câmera, pesquise duas palavras presentes em seções diferentes, mostre a classe `ArticleEntry` e seu método sobrescrito. Faça uma rodada curta do quiz e abra `/api/quiz/check?id=q-keys&answer=1` para relacionar o resultado na interface à regra Java. Finalize mostrando como o caderno guarda dados locais sem confundir esse estado com o domínio do servidor.

## Comunidade: composição, encapsulamento e consistência

`CommunityHttp` compõe `CommunityService`, que recebe `CommunityRepository` pelo construtor. O HTTP lê formulários e cookies; o serviço decide quem pode publicar, comentar, curtir ou excluir; cada implementação de armazenamento conhece seu formato. Essa separação evita misturar regras de identidade com renderização React.

`Post` compõe uma coleção de `Comment` e um conjunto de identificadores das contas que curtiram. Seus construtores usam `List.copyOf` e `Set.copyOf`: ninguém consegue modificar essas coleções por uma referência externa. O serviço cria um novo `State` e só o assume após persistir, evitando confirmar operações quando o disco falha. Métodos sincronizados serializam alterações concorrentes da mesma instalação.

Na apresentação, crie duas contas: uma publica e a outra responde e curte. Mostre que a segunda não pode excluir a publicação da primeira, que spoilers são filtrados pelo Java e que as conversas permanecem depois de reiniciar. Explique a diferença entre conta compartilhada no servidor, sessão temporária em cookie e caderno privado no navegador. Execute `npm.cmd test` para demonstrar os testes HTTP reais e de persistência além do catálogo.

## Interface de persistência em uso real

`CommunityStore implements CommunityRepository` grava o arquivo local. `PostgresCommunityRepository implements CommunityRepository` usa JDBC, tabelas relacionais e transações. `CommunityService` não precisa conhecer SQL ou caminhos de arquivos: recebe o contrato pelo construtor. `CommunityRepositories` seleciona a implementação pelas variáveis do ambiente.

É uma demonstração concreta de abstração, injeção por construtor e polimorfismo: o mesmo cadastro, mural e validações são exercitados com as duas implementações. No PostgreSQL, a revisão impede sobrescrever uma gravação concorrente. Uma falha de constraint provoca rollback antes que o serviço confirme a operação.

O modo local continua usando apenas o JDK; a hospedagem inclui pgJDBC, sem substituir as classes Java por um framework. Mostre a interface, as duas classes `implements`, o construtor do serviço e os testes `PostgresRepositoryTest` para relacionar a arquitetura à matéria.
