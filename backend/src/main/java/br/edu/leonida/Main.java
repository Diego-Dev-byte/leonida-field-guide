package br.edu.leonida;

import br.edu.leonida.http.Json;
import br.edu.leonida.http.StaticFiles;
import br.edu.leonida.community.*;
import br.edu.leonida.model.Category;
import br.edu.leonida.repository.InMemoryEntryRepository;
import br.edu.leonida.service.CatalogService;
import br.edu.leonida.service.QuizService;
import com.sun.net.httpserver.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.io.IOException;
import java.util.*;
import java.util.concurrent.Executors;

public final class Main {
    public static void main(String[] args) throws IOException {
        var catalog = new CatalogService(new InMemoryEntryRepository());
        var quiz = new QuizService();
        if (args.length == 2 && args[0].equals("--export")) {
            Files.writeString(Path.of(args[1]), Json.entries(catalog.search("", null, true)), StandardCharsets.UTF_8);
            return;
        }
        if (args.length == 2 && args[0].equals("--export-quiz")) {
            Files.writeString(Path.of(args[1]), Json.quiz(quiz.findAll(null), true), StandardCharsets.UTF_8);
            return;
        }
        var repository = CommunityRepositories.fromEnvironment(System.getenv());
        if (args.length == 2 && args[0].equals("--import-community")) {
            if (!repository.shared()) throw new IllegalArgumentException("Importação exige PostgreSQL configurado.");
            Path source = Path.of(args[1]);
            if (!Files.isRegularFile(source)) throw new IOException("Arquivo de origem não encontrado; nada foi importado.");
            var target = repository.load();
            if (!target.accounts().isEmpty() || !target.posts().isEmpty()) throw new IOException("O banco de destino deve estar vazio; nenhum registro foi substituído.");
            var snapshot = new CommunityStore(source).load(); repository.save(snapshot);
            System.out.println("Importação concluída: " + snapshot.accounts().size() + " contas e " + snapshot.posts().size() + " publicações."); return;
        }
        int port = Integer.parseInt(System.getenv().getOrDefault("PORT", "8080"));
        String host = System.getenv().getOrDefault("BIND_ADDRESS", "127.0.0.1");
        var community = new CommunityService(repository);
        var server = HttpServer.create(new InetSocketAddress(host, port), 0);
        if (!System.getenv().getOrDefault("STATIC_DIR", "").isBlank())
            server.createContext("/", new StaticFiles(Path.of(System.getenv("STATIC_DIR"))));
        server.createContext("/api/community/", new CommunityHttp(community, "production".equals(System.getenv("APP_ENV")), "true".equals(System.getenv("TRUST_PROXY")))::handle);
        server.createContext("/api", exchange -> handle(exchange, catalog, quiz, repository.kind()));
        server.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
        Runtime.getRuntime().addShutdownHook(new Thread(() -> server.stop(0)));
        server.start();
        System.out.println("Leonida: http://" + host + ":" + port + " | comunidade: " + repository.kind());
    }

    private static void handle(HttpExchange exchange, CatalogService catalog, QuizService quiz, String storage) throws IOException {
        try {
            if (!exchange.getRequestMethod().equals("GET")) {
                exchange.getResponseHeaders().set("Allow", "GET");
                send(exchange, 405, "{\"error\":\"Método não permitido\"}"); return;
            }
            Map<String, String> query = new HashMap<>();
            String raw = exchange.getRequestURI().getRawQuery();
            if (raw != null) for (String pair : raw.split("&")) {
                String[] parts = pair.split("=", 2);
                query.put(URLDecoder.decode(parts[0], StandardCharsets.UTF_8), parts.length == 2 ? URLDecoder.decode(parts[1], StandardCharsets.UTF_8) : "");
            }
            boolean spoilers = query.getOrDefault("spoilers", "false").equals("true");
            String path = exchange.getRequestURI().getPath();
            if (path.equals("/api/health")) { send(exchange, 200, "{\"status\":\"ok\",\"service\":\"leonida-java\",\"version\":2,\"communityVersion\":1,\"storage\":" + Json.quote(storage) + ",\"entryCount\":" + catalog.search("", null, true).size() + "}"); return; }
            if (path.equals("/api/quiz")) {
                send(exchange, 200, Json.quiz(quiz.findAll(query.get("topic")), false)); return;
            }
            if (path.equals("/api/quiz/check")) {
                var question = quiz.findById(query.get("id"));
                if (question.isEmpty()) { send(exchange, 404, "{\"error\":\"Questão não encontrada\"}"); return; }
                int answer = Integer.parseInt(query.getOrDefault("answer", "-1"));
                send(exchange, 200, Json.quizResult(question.get(), answer)); return;
            }
            if (path.equals("/api/entries")) {
                Category category = query.containsKey("category") ? Category.valueOf(query.get("category").toUpperCase(Locale.ROOT)) : null;
                send(exchange, 200, Json.entries(catalog.search(query.get("q"), category, spoilers))); return;
            }
            if (path.startsWith("/api/entries/")) {
                var entry = catalog.findById(path.substring("/api/entries/".length()), spoilers);
                send(exchange, entry.isPresent() ? 200 : 404, entry.map(Json::entry).orElse("{\"error\":\"Verbete não encontrado\"}")); return;
            }
            send(exchange, 404, "{\"error\":\"Rota não encontrada\"}");
        } catch (IllegalArgumentException error) {
            send(exchange, 400, "{\"error\":\"Parâmetros inválidos\"}");
        } catch (Exception error) {
            System.err.println("Falha na API: " + error.getClass().getSimpleName());
            send(exchange, 500, "{\"error\":\"Erro interno\"}");
        } finally { exchange.close(); }
    }

    private static void send(HttpExchange exchange, int status, String body) throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        exchange.getResponseHeaders().set("X-Content-Type-Options", "nosniff");
        exchange.getResponseHeaders().set("X-Leonida-Version", "2");
        exchange.getResponseHeaders().set("Cache-Control", "no-store");
        exchange.sendResponseHeaders(status, bytes.length);
        exchange.getResponseBody().write(bytes);
    }
}
