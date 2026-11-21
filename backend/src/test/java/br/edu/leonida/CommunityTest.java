package br.edu.leonida;

import br.edu.leonida.community.*;
import com.sun.net.httpserver.HttpServer;
import java.net.*;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.*;

/** HTTP real com cookies, duas contas e arquivo isolado: não grava no mural do usuário. */
public final class CommunityTest {
    private static int checks;
    private static void check(boolean value, String message) { checks++; if (!value) throw new AssertionError(message); }
    private static HttpClient client() { return HttpClient.newBuilder().cookieHandler(new CookieManager(null, CookiePolicy.ACCEPT_ALL)).build(); }
    private static HttpResponse<String> call(HttpClient client, String base, String path, Map<String, String> form) throws Exception {
        var req = HttpRequest.newBuilder(URI.create(base + path));
        if (form != null) {
            String body = form.entrySet().stream().map(e -> URLEncoder.encode(e.getKey(), StandardCharsets.UTF_8) + "=" + URLEncoder.encode(e.getValue(), StandardCharsets.UTF_8)).collect(java.util.stream.Collectors.joining("&"));
            req.header("X-Requested-With", "Leonida").header("Content-Type", "application/x-www-form-urlencoded").POST(HttpRequest.BodyPublishers.ofString(body));
        }
        return client.send(req.build(), HttpResponse.BodyHandlers.ofString());
    }
    public static void main(String[] args) throws Exception {
        Path dir = Files.createTempDirectory("leonida-community-test-"); Path file = dir.resolve("community.bin");
        boolean postgres = "true".equals(System.getenv("LEONIDA_TEST_POSTGRES"));
        if (postgres && !System.getenv().getOrDefault("JDBC_DATABASE_URL", "").endsWith("/leonida_test"))
            throw new IllegalArgumentException("Testes PostgreSQL só aceitam banco descartável chamado leonida_test.");
        CommunityRepository store = postgres ? CommunityRepositories.fromEnvironment(System.getenv()) : new CommunityStore(file);
        if (!store.load().accounts().isEmpty()) throw new IllegalArgumentException("Banco de teste deve iniciar vazio.");
        var service = new CommunityService(store);
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        var executor = Executors.newVirtualThreadPerTaskExecutor(); server.setExecutor(executor);
        server.createContext("/api/community/", new CommunityHttp(service)::handle); server.start();
        String base = "http://127.0.0.1:" + server.getAddress().getPort() + "/api/community/";
        var alice = client(); var bob = client(); var guest = client();
        var account = Map.of("handle", "alice_test", "name", "Alice", "password", "senha-de-teste-123");
        try {
            check(call(guest, base, "me", null).body().equals("null"), "Visitante sem identidade");
            check(call(guest, base, "posts", Map.of("body", "sem conta")).statusCode() == 401, "Publicação exige login");
            var registered = call(alice, base, "register", account);
            check(registered.statusCode() == 200 && registered.body().contains("Alice"), "Cadastro");
            check(!registered.body().contains("hash") && !registered.body().contains("password"), "Perfil não vaza credenciais");
            String cookie = registered.headers().firstValue("set-cookie").orElseThrow();
            check(cookie.contains("HttpOnly") && cookie.contains("SameSite=Strict") && cookie.contains("Path=/api/community"), "Cookie restrito");
            check(call(alice, base, "me", null).body().contains("alice_test"), "Sessão reconhecida");
            check(call(bob, base, "register", account).statusCode() == 409, "Usuário duplicado recusado");
            check(call(bob, base, "login", Map.of("handle", "alice_test", "password", "incorreta123")).statusCode() == 401, "Senha incorreta recusada");
            check(call(bob, base, "register", Map.of("handle", "bob_test", "name", "Bob", "password", "outra-senha-123")).statusCode() == 200, "Segunda conta");
            check(call(alice, base, "posts", Map.of("body", "  ")).statusCode() == 400, "Publicação vazia recusada");
            check(call(alice, base, "posts", Map.of("body", "teste", "topic", "invalido")).statusCode() == 400, "Tema inválido recusado");
            String body = "Câmera, \"foto\" e <script>alert(1)</script>\nExperiência pessoal.";
            check(call(alice, base, "posts", Map.of("body", body, "topic", "fotografia", "authorId", "bob_test")).statusCode() == 200, "Publicação com Unicode e caracteres especiais");
            var post = store.load().posts().getFirst(); String id = post.id();
            check(post.authorId().equals(store.load().accounts().stream().filter(a -> a.handle().equals("alice_test")).findFirst().orElseThrow().id()), "Autor fornecido pelo cliente é ignorado");
            check(call(bob, base, "posts", null).body().contains("fotografia"), "Outra sessão lê publicação compartilhada");
            check(call(bob, base, "posts/" + id + "/like", Map.of()).statusCode() == 200, "Curtir");
            check(call(bob, base, "posts", null).body().contains("\"liked\":true"), "Estado pessoal da curtida");
            check(call(alice, base, "posts", null).body().contains("\"liked\":false"), "Curtida não muda estado de outra pessoa");
            call(bob, base, "posts/" + id + "/like", Map.of());
            check(store.load().posts().getFirst().likes().isEmpty(), "Descurtir");
            check(call(bob, base, "posts/" + id + "/comment", Map.of("body", "Gostei da ideia")).statusCode() == 200, "Comentar como outra pessoa");
            call(bob, base, "posts/" + id + "/comment", Map.of("body", "spoiler-resposta", "spoiler", "true"));
            check(!call(alice, base, "posts", null).body().contains("spoiler-resposta"), "Spoiler de comentário protegido na API");
            check(call(alice, base, "posts?spoilers=true", null).body().contains("spoiler-resposta"), "Spoiler de comentário liberado");
            String commentId = store.load().posts().getFirst().comments().getFirst().id();
            check(call(alice, base, "posts/" + id + "/delete-comment", Map.of("commentId", commentId)).statusCode() == 403, "Não apaga comentário alheio");
            check(call(bob, base, "posts/" + id + "/delete-comment", Map.of("commentId", commentId)).statusCode() == 200, "Autor apaga seu comentário");
            call(alice, base, "posts", Map.of("body", "spoiler-publicacao", "spoiler", "true"));
            check(!call(guest, base, "posts", null).body().contains("spoiler-publicacao"), "Spoiler de publicação protegido");
            check(call(guest, base, "posts?spoilers=true", null).body().contains("spoiler-publicacao"), "Spoiler liberado explicitamente");
            check(call(bob, base, "posts/" + id + "/delete", Map.of()).statusCode() == 403, "Não apaga publicação alheia");
            check(call(bob, base, "posts/ausente/like", Map.of()).statusCode() == 404, "Publicação ausente");
            var raw = HttpRequest.newBuilder(URI.create(base + "posts")).POST(HttpRequest.BodyPublishers.ofString("body=forjado")).build();
            check(guest.send(raw, HttpResponse.BodyHandlers.ofString()).statusCode() == 403, "Formulário externo sem cabeçalho recusado");
            check(call(alice, base, "posts", Map.of("body", "ç".repeat(4000))).statusCode() == 200, "Limite de caracteres Unicode aceito");
            check(call(alice, base, "posts", Map.of("body", "a".repeat(4001))).statusCode() == 400, "Acima do limite recusado");
            var reloaded = new CommunityService(postgres ? CommunityRepositories.fromEnvironment(System.getenv()) : new CommunityStore(file));
            check(reloaded.me("").equals("null") && reloaded.feed("", true).contains("spoiler-resposta"), "Reinício preserva conversas e não sessões");
            check(reloaded.authenticate(false, account).user().contains("Alice"), "Conta funciona após recarregar disco");
            check(store.load().accounts().stream().noneMatch(a -> a.hash().equals(account.get("password"))), "Senha não é armazenada em texto");
            call(alice, base, "logout", Map.of());
            check(call(alice, base, "me", null).body().equals("null"), "Logout invalida sessão");
            check(call(alice, base, "posts/" + id + "/like", Map.of()).statusCode() == 401, "Sessão encerrada não escreve");
            check(call(alice, base, "login", account).statusCode() == 200, "Login após logout");
            check(call(alice, base, "posts/" + id + "/delete", Map.of()).statusCode() == 200, "Autor exclui publicação");
            check(store.load().posts().stream().noneMatch(p -> p.id().equals(id)), "Exclusão persistida com comentários");
            // Falha de disco não publica um estado que não foi salvo.
            Path blockedFile = dir.resolve("blocked.bin");
            var broken = new CommunityService(new CommunityStore(blockedFile));
            Files.createDirectory(blockedFile);
            try { broken.authenticate(true, account); throw new AssertionError("Deveria recusar substituir diretório"); }
            catch (java.io.IOException expected) { checks++; }
            Files.delete(blockedFile);
            check(broken.authenticate(true, account).user().contains("Alice"), "Falha de gravação não retém conta em memória");
            Files.delete(blockedFile);
            check(broken.feed("", true).equals("[]"), "Instalação nova inicia vazia");
            int limited = 0;
            for (int i = 0; i < 16; i++) limited = call(guest, base, "login", Map.of()).statusCode();
            check(limited == 429, "Limite de tentativas de autenticação");
            System.out.println("Comunidade: " + checks + " verificações HTTP/persistência passaram.");
        } finally {
            server.stop(0); executor.close();
            Files.deleteIfExists(file); Files.deleteIfExists(dir);
        }
    }
}
