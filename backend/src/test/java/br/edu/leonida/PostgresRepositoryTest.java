package br.edu.leonida;

import br.edu.leonida.community.*;
import br.edu.leonida.community.CommunityStore.*;
import java.io.IOException;
import java.util.*;

/** Exige um banco local descartável; nunca aceita nome de banco de produção. */
public final class PostgresRepositoryTest {
    private static int checks;
    private static void check(boolean condition, String message) { checks++; if (!condition) throw new AssertionError(message); }
    public static void main(String[] args) throws Exception {
        if (!"true".equals(System.getenv("LEONIDA_TEST_POSTGRES")) || !System.getenv().getOrDefault("JDBC_DATABASE_URL", "").endsWith("/leonida_test"))
            throw new IllegalArgumentException("Use somente banco descartável leonida_test com LEONIDA_TEST_POSTGRES=true.");
        var config = new DatabaseConfig(System.getenv());
        var a = new PostgresCommunityRepository(config); var b = new PostgresCommunityRepository(config);
        var first = a.load(); b.load();
        var accounts = new ArrayList<>(first.accounts());
        var account = new Account(UUID.randomUUID().toString(), "transaction_test", "Transação", "salt", "hash"); accounts.add(account);
        a.save(new State(accounts, first.posts()));
        try { b.save(first); throw new AssertionError("Escrita antiga deveria falhar"); }
        catch (CommunityRepository.Conflict expected) { checks++; }
        check(b.load().accounts().stream().anyMatch(v -> v.id().equals(account.id())), "Conflito não apaga gravação concorrente");
        var current = a.load(); var broken = new ArrayList<>(current.accounts());
        broken.add(new Account(UUID.randomUUID().toString(), "transaction_test", "Duplicado", "salt", "hash"));
        try { a.save(new State(broken, current.posts())); throw new AssertionError("Constraint deveria recusar duplicidade"); }
        catch (IOException expected) { checks++; }
        var after = a.load();
        check(after.accounts().size() == current.accounts().size(), "Rollback preserva dados");
        var p = new Post(UUID.randomUUID().toString(), account.id(), "Transação com Unicode: coração ♥", "dicas", false,
            "2026-11-21T12:00:00Z", Set.of(account.id()), List.of(new Comment(UUID.randomUUID().toString(), account.id(), "Comentário", false, "2026-11-21T12:01:00Z")));
        var posts = new ArrayList<>(after.posts()); posts.add(p); a.save(new State(after.accounts(), posts));
        var persisted = b.load().posts().stream().filter(v -> v.id().equals(p.id())).findFirst().orElseThrow();
        check(persisted.equals(p), "Post, comentário e curtida persistidos numa transação");
        var state = b.load(); b.save(new State(state.accounts(), state.posts().stream().filter(v -> !v.id().equals(p.id())).toList()));
        try (var connection = config.connect(); var sql = connection.prepareStatement("SELECT (SELECT count(*) FROM leonida_private.comments WHERE post_id=?) + (SELECT count(*) FROM leonida_private.likes WHERE post_id=?)")) {
            sql.setString(1, p.id()); sql.setString(2, p.id()); try (var r = sql.executeQuery()) { r.next(); check(r.getInt(1) == 0, "Cascade remove comentários e curtidas"); }
        }
        try (var connection = config.connect(); var sql = connection.createStatement(); var r = sql.executeQuery("SELECT count(*) FROM pg_tables WHERE schemaname='leonida_private' AND rowsecurity")) {
            r.next(); check(r.getInt(1) == 5, "Tabelas privadas com RLS habilitado");
        }
        System.out.println("PostgreSQL: " + checks + " verificações transacionais passaram.");
    }
}
