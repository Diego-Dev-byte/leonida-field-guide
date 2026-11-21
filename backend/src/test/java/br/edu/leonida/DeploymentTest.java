package br.edu.leonida;

import br.edu.leonida.community.*;
import br.edu.leonida.http.StaticFiles;
import com.sun.net.httpserver.HttpServer;
import java.net.*;
import java.net.http.*;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.Executors;

public final class DeploymentTest {
    private static int checks;
    private static void check(boolean condition, String message) { checks++; if (!condition) throw new AssertionError(message); }
    private static void invalid(Map<String, String> env) {
        try { new DatabaseConfig(env); throw new AssertionError("Configuração inválida aceita"); }
        catch (IllegalArgumentException expected) { checks++; }
    }
    public static void main(String[] args) throws Exception {
        try { CommunityRepositories.fromEnvironment(Map.of("APP_ENV", "production")); throw new AssertionError("Produção sem banco aceita"); }
        catch (IllegalArgumentException expected) { checks++; }
        invalid(Map.of());
        invalid(Map.of("JDBC_DATABASE_URL", "postgresql://usuario:senha@host/banco"));
        invalid(Map.of("JDBC_DATABASE_URL", "jdbc:postgresql://host/banco?password=segredo"));
        invalid(Map.of("JDBC_DATABASE_URL", "jdbc:postgresql://host/banco", "DATABASE_USER", "u", "DATABASE_PASSWORD", "senha", "APP_ENV", "production", "DATABASE_SSL_MODE", "disable"));
        var config = new DatabaseConfig(Map.of("JDBC_DATABASE_URL", "jdbc:postgresql://localhost:5432/banco", "DATABASE_USER", "u", "DATABASE_PASSWORD", "senha-secreta"));
        check(!config.toString().contains("senha-secreta"), "Configuração não vaza segredo");
        try (var resource = DeploymentTest.class.getResourceAsStream("/certs/supabase-ca.crt")) {
            if (resource == null) throw new AssertionError("CA pública do Supabase ausente");
            var cert = (java.security.cert.X509Certificate) java.security.cert.CertificateFactory.getInstance("X.509").generateCertificate(resource);
            cert.checkValidity();
            check(cert.getBasicConstraints() >= 0, "Certificado público é uma CA");
            check(java.util.HexFormat.of().formatHex(java.security.MessageDigest.getInstance("SHA-256").digest(cert.getEncoded()))
                .equals("807025ad50d4ed219d2c9c7d299c004f824eb00cf7f65afef607d07b72e6cafa"), "Fingerprint da CA do Supabase");
        }
        var dir = Files.createTempDirectory("leonida-static-test-");
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        var executor = Executors.newVirtualThreadPerTaskExecutor(); server.setExecutor(executor);
        try {
            Files.writeString(dir.resolve("index.html"), "<!doctype html><title>Leonida</title>");
            Files.createDirectory(dir.resolve("assets")); Files.writeString(dir.resolve("assets/app.js"), "console.log('Leonida');");
            Files.writeString(dir.resolve(".secret.json"), "secret");
            server.createContext("/", new StaticFiles(dir)); server.start();
            var community = new CommunityService(new CommunityStore(dir.resolve("community.bin")));
            server.createContext("/api/community/", new CommunityHttp(community, true, false)::handle);
            String base = "http://127.0.0.1:" + server.getAddress().getPort();
            var client = HttpClient.newHttpClient();
            var index = client.send(HttpRequest.newBuilder(URI.create(base + "/")).build(), HttpResponse.BodyHandlers.ofString());
            check(index.statusCode() == 200 && index.body().contains("Leonida"), "React servido na raiz");
            check(index.headers().firstValue("content-security-policy").orElse("").contains("frame-ancestors 'none'"), "Política do HTML");
            check(index.headers().firstValue("cache-control").orElse("").equals("no-cache"), "HTML pode atualizar após deploy");
            var asset = client.send(HttpRequest.newBuilder(URI.create(base + "/assets/app.js")).build(), HttpResponse.BodyHandlers.ofString());
            check(asset.headers().firstValue("content-type").orElse("").contains("javascript"), "MIME de módulos JavaScript");
            check(asset.headers().firstValue("cache-control").orElse("").contains("immutable"), "Cache de assets com hash");
            var head = client.send(HttpRequest.newBuilder(URI.create(base + "/assets/app.js")).method("HEAD", HttpRequest.BodyPublishers.noBody()).build(), HttpResponse.BodyHandlers.ofString());
            check(head.statusCode() == 200 && head.body().isEmpty(), "HEAD sem corpo");
            for (String path : List.of("/.secret.json", "/../.env", "/%2e%2e/README.md", "/inexistente.js")) {
                check(client.send(HttpRequest.newBuilder(URI.create(base + path)).build(), HttpResponse.BodyHandlers.ofString()).statusCode() == 404, "Arquivo privado ou ausente recusado");
            }
            check(client.send(HttpRequest.newBuilder(URI.create(base + "/")).POST(HttpRequest.BodyPublishers.noBody()).build(), HttpResponse.BodyHandlers.ofString()).statusCode() == 405, "Arquivos somente leitura");
            var register = HttpRequest.newBuilder(URI.create(base + "/api/community/register"))
                .header("X-Requested-With", "Leonida").header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString("handle=deploy_test&name=Deploy&password=senha-descartavel")).build();
            var login = client.send(register, HttpResponse.BodyHandlers.ofString());
            check(login.statusCode() == 200 && login.headers().firstValue("set-cookie").orElse("").contains("; Secure"), "Cookie Secure obrigatório na configuração de produção");
            check(!login.body().contains("password") && !login.body().contains("salt"), "Resposta de cadastro não inclui credenciais");
            System.out.println("Deploy: " + checks + " verificações de configuração/HTTP passaram.");
        } finally {
            server.stop(0); executor.close();
            Files.deleteIfExists(dir.resolve("assets/app.js")); Files.deleteIfExists(dir.resolve("assets"));
            Files.deleteIfExists(dir.resolve("community.bin"));
            Files.deleteIfExists(dir.resolve(".secret.json")); Files.deleteIfExists(dir.resolve("index.html")); Files.deleteIfExists(dir);
        }
    }
}
