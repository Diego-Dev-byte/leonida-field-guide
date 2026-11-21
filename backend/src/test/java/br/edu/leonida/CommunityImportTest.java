package br.edu.leonida;

import br.edu.leonida.community.*;
import java.io.IOException;
import java.nio.file.*;
import java.util.*;

public final class CommunityImportTest {
    public static void main(String[] args) throws Exception {
        if (!"true".equals(System.getenv("LEONIDA_TEST_POSTGRES")) || !System.getenv().getOrDefault("JDBC_DATABASE_URL", "").endsWith("/leonida_import_test"))
            throw new IllegalArgumentException("Use somente banco descartável leonida_import_test.");
        var dir = Files.createTempDirectory("leonida-import-test-"); var file = dir.resolve("community.bin"); int checks = 0;
        try {
            var source = new CommunityService(new CommunityStore(file));
            var credentials = Map.of("handle", "migracao_test", "name", "Migração", "password", "senha-teste-migracao");
            var login = source.authenticate(true, credentials);
            source.publish(login.token(), Map.of("body", "Experiência preservada", "topic", "experiencias"));
            byte[] original = Files.readAllBytes(file);
            Main.main(new String[] { "--import-community", file.toString() });
            var repo = CommunityRepositories.fromEnvironment(System.getenv()); var state = repo.load();
            if (state.accounts().size() != 1 || state.posts().size() != 1) throw new AssertionError("Migração incompleta"); checks++;
            var target = new CommunityService(repo);
            if (!target.authenticate(false, credentials).user().contains("Migração")) throw new AssertionError("Senha não preservada"); checks++;
            try { Main.main(new String[] { "--import-community", file.toString() }); throw new AssertionError("Destino não vazio aceito"); }
            catch (IOException expected) { checks++; }
            if (!Arrays.equals(original, Files.readAllBytes(file))) throw new AssertionError("Origem alterada"); checks++;
            if (repo.load().posts().size() != 1) throw new AssertionError("Destino alterado na segunda importação"); checks++;
            System.out.println("Importação: " + checks + " verificações de migração passaram.");
        } finally { Files.deleteIfExists(file); Files.deleteIfExists(dir); }
    }
}
