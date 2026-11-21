package br.edu.leonida.community;

import br.edu.leonida.http.Json;
import com.sun.net.httpserver.HttpExchange;
import java.io.IOException;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.*;

public final class CommunityHttp {
    private final CommunityService service;
    private final boolean secureCookies;
    private final boolean trustProxy;
    private final Map<String, ArrayDeque<Long>> authAttempts = new HashMap<>();
    public CommunityHttp(CommunityService service) { this(service, false, false); }
    public CommunityHttp(CommunityService service, boolean secureCookies, boolean trustProxy) {
        this.service = service; this.secureCookies = secureCookies; this.trustProxy = trustProxy;
    }
    private synchronized void limitAuthentication(HttpExchange e) {
        long now = System.currentTimeMillis();
        authAttempts.values().forEach(times -> { while (!times.isEmpty() && times.peekFirst() <= now - 60000) times.removeFirst(); });
        authAttempts.entrySet().removeIf(entry -> entry.getValue().isEmpty());
        String address = e.getRemoteAddress().getAddress().getHostAddress();
        if (trustProxy) {
            String forwarded = e.getRequestHeaders().getFirst("X-Forwarded-For");
            if (forwarded != null) {
                // O Render acrescenta o IP à direita. Não confiar em valores iniciais enviados pelo cliente.
                String[] chain = forwarded.split(","); String last = chain[chain.length - 1].strip();
                if (last.matches("[0-9a-fA-F:.]{3,64}")) address = last;
            }
        }
        if (!authAttempts.containsKey(address) && authAttempts.size() >= 4096)
            throw new CommunityService.Failure(429, "Muitas tentativas. Aguarde um minuto.");
        var times = authAttempts.computeIfAbsent(address, key -> new ArrayDeque<>());
        if (times.size() >= 15) throw new CommunityService.Failure(429, "Muitas tentativas. Aguarde um minuto.");
        times.addLast(now);
    }
    public void handle(HttpExchange exchange) throws IOException {
        try {
            String path = exchange.getRequestURI().getPath().substring("/api/community".length());
            String token = Arrays.stream(exchange.getRequestHeaders().getOrDefault("Cookie", List.of()).stream()
                .collect(java.util.stream.Collectors.joining(";")).split(";"))
                .map(String::strip).filter(s -> s.startsWith("leonida_session=")).map(s -> s.substring(16))
                .map(s -> s.length() >= 2 && s.startsWith("\"") && s.endsWith("\"") ? s.substring(1, s.length() - 1) : s).findFirst().orElse("");
            String method = exchange.getRequestMethod();
            if (!method.equals("GET") && !method.equals("POST")) {
                exchange.getResponseHeaders().set("Allow", "GET, POST"); send(exchange, 405, "{\"error\":\"Método não permitido\"}"); return;
            }
            if (method.equals("GET")) {
                if (path.equals("/me")) { send(exchange, 200, service.me(token)); return; }
                if (path.equals("/posts")) {
                    boolean spoilers = "spoilers=true".equals(exchange.getRequestURI().getRawQuery());
                    send(exchange, 200, service.feed(token, spoilers)); return;
                }
                throw new CommunityService.Failure(404, "Rota não encontrada.");
            }
            // Cabeçalho não simples impede envios por formulários de outros sites. Não há CORS aberto.
            if (!"Leonida".equals(exchange.getRequestHeaders().getFirst("X-Requested-With")))
                throw new CommunityService.Failure(403, "Origem da operação não autorizada.");
            if (!Optional.ofNullable(exchange.getRequestHeaders().getFirst("Content-Type")).orElse("").startsWith("application/x-www-form-urlencoded"))
                throw new CommunityService.Failure(415, "Use formulário UTF-8.");
            byte[] bytes = exchange.getRequestBody().readNBytes(64001);
            if (bytes.length > 64000) throw new CommunityService.Failure(413, "Publicação muito grande.");
            var form = new HashMap<String, String>();
            for (String pair : new String(bytes, StandardCharsets.UTF_8).split("&")) {
                String[] parts = pair.split("=", 2);
                form.put(URLDecoder.decode(parts[0], StandardCharsets.UTF_8), URLDecoder.decode(parts.length > 1 ? parts[1] : "", StandardCharsets.UTF_8));
            }
            if (path.equals("/register") || path.equals("/login")) {
                limitAuthentication(exchange);
                var login = service.authenticate(path.equals("/register"), form);
                cookie(exchange, login.token(), 86400); send(exchange, 200, login.user()); return;
            }
            if (path.equals("/logout")) { service.logout(token); cookie(exchange, "", 0); }
            else if (path.equals("/posts")) service.publish(token, form);
            else {
                String[] parts = path.split("/");
                if (parts.length != 4 || !parts[1].equals("posts")) throw new CommunityService.Failure(404, "Rota não encontrada.");
                service.interact(token, parts[2], parts[3], form);
            }
            send(exchange, 200, "{\"ok\":true}");
        } catch (CommunityService.Failure e) { send(exchange, e.status, "{\"error\":" + Json.quote(e.getMessage()) + "}"); }
        catch (IllegalArgumentException e) { send(exchange, 400, "{\"error\":\"Formulário inválido\"}"); }
        catch (IOException e) {
            System.err.println("Persistência da comunidade indisponível: " + e.getClass().getSimpleName());
            exchange.getResponseHeaders().set("Retry-After", "2");
            send(exchange, 503, "{\"error\":\"A comunidade está temporariamente indisponível. Sua operação não foi confirmada; tente novamente.\"}");
        }
        catch (Exception e) {
            System.err.println("Falha na comunidade: " + e.getClass().getSimpleName());
            send(exchange, 500, "{\"error\":\"Não foi possível salvar. Tente novamente.\"}");
        } finally { exchange.close(); }
    }
    private void cookie(HttpExchange e, String token, int age) {
        boolean secure = secureCookies || e instanceof com.sun.net.httpserver.HttpsExchange;
        e.getResponseHeaders().add("Set-Cookie", "leonida_session=" + token + "; Path=/api/community; HttpOnly; SameSite=Strict; Max-Age=" + age + (secure ? "; Secure" : ""));
    }
    private void send(HttpExchange e, int status, String body) throws IOException {
        e.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        e.getResponseHeaders().set("Cache-Control", "no-store");
        e.getResponseHeaders().set("X-Content-Type-Options", "nosniff");
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8); e.sendResponseHeaders(status, bytes.length); e.getResponseBody().write(bytes);
    }
}
