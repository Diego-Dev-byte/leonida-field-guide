package br.edu.leonida.http;

import com.sun.net.httpserver.*;
import java.io.IOException;
import java.nio.file.*;
import java.util.Map;

/** Serve apenas a distribuição React. Rotas da API têm contextos mais específicos. */
public final class StaticFiles implements HttpHandler {
    private final Path root;
    private static final Map<String, String> MIME = Map.ofEntries(
        Map.entry("html", "text/html; charset=utf-8"), Map.entry("js", "text/javascript; charset=utf-8"),
        Map.entry("css", "text/css; charset=utf-8"), Map.entry("json", "application/json; charset=utf-8"),
        Map.entry("svg", "image/svg+xml"), Map.entry("jpg", "image/jpeg"), Map.entry("jpeg", "image/jpeg"),
        Map.entry("png", "image/png"), Map.entry("webp", "image/webp"), Map.entry("ico", "image/x-icon"),
        Map.entry("woff2", "font/woff2"), Map.entry("txt", "text/plain; charset=utf-8"));
    public StaticFiles(Path root) throws IOException {
        this.root = root.toRealPath();
        if (!Files.isRegularFile(this.root.resolve("index.html"))) throw new IOException("Distribuição React ausente; execute o build do frontend.");
    }
    @Override public void handle(HttpExchange e) throws IOException {
        try {
            if (!e.getRequestMethod().equals("GET") && !e.getRequestMethod().equals("HEAD")) {
                e.getResponseHeaders().set("Allow", "GET, HEAD"); e.sendResponseHeaders(405, -1); return;
            }
            String path = e.getRequestURI().getPath();
            if (path.equals("/")) path = "/index.html";
            Path file = root.resolve(path.substring(1)).normalize();
            if (!file.startsWith(root) || path.contains("\\") || path.contains("/.") || !Files.isRegularFile(file)
                || !file.toRealPath().startsWith(root)) { e.sendResponseHeaders(404, -1); return; }
            String name = file.getFileName().toString();
            String extension = name.substring(name.lastIndexOf('.') + 1);
            if (!MIME.containsKey(extension)) { e.sendResponseHeaders(404, -1); return; }
            e.getResponseHeaders().set("Content-Type", MIME.get(extension));
            e.getResponseHeaders().set("X-Content-Type-Options", "nosniff");
            e.getResponseHeaders().set("Referrer-Policy", "strict-origin-when-cross-origin");
            e.getResponseHeaders().set("X-Frame-Options", "DENY");
            e.getResponseHeaders().set("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'");
            e.getResponseHeaders().set("Cache-Control", path.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache");
            long size = Files.size(file);
            if (e.getRequestMethod().equals("HEAD")) {
                e.getResponseHeaders().set("Content-Length", Long.toString(size)); e.sendResponseHeaders(200, -1);
            } else {
                e.sendResponseHeaders(200, size); Files.copy(file, e.getResponseBody());
            }
        } finally { e.close(); }
    }
}
