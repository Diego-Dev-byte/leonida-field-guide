package br.edu.leonida.community;

import br.edu.leonida.community.CommunityStore.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.sql.*;
import java.time.OffsetDateTime;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Snapshot de leitura consistente; escritas incrementais e transacionais com controle de revisão. */
public final class PostgresCommunityRepository implements CommunityRepository {
    private final DatabaseConfig config;
    private State baseline;
    private long revision;
    public PostgresCommunityRepository(DatabaseConfig config) throws IOException {
        this.config = config;
        try (var connection = config.connect()) {
            // Banco já migrado: a credencial de execução não precisa criar schemas no database.
            if (schemaReady(connection)) return;
            connection.setAutoCommit(false);
            try (var sql = connection.createStatement()) {
                // Migrações concorrentes de deploys usam a mesma trava transacional.
                sql.execute("SELECT pg_advisory_xact_lock(7648921201)");
                try (var resource = getClass().getResourceAsStream("/db/community.sql")) {
                    if (resource == null) throw new IOException("Migração db/community.sql ausente do classpath.");
                    for (String command : new String(resource.readAllBytes(), StandardCharsets.UTF_8).split(";"))
                        if (!command.isBlank()) sql.execute(command);
                }
                try (var result = sql.executeQuery("SELECT schema_version FROM leonida_private.revision WHERE id=1")) {
                    if (!result.next() || result.getInt(1) != 1) throw new IOException("Versão do banco incompatível com este servidor.");
                }
                connection.commit();
            }
        } catch (SQLException e) { throw failure(e); }
    }
    private boolean schemaReady(Connection connection) throws SQLException, IOException {
        try (var sql = connection.createStatement(); var r = sql.executeQuery("SELECT schema_version FROM leonida_private.revision WHERE id=1")) {
            if (!r.next() || r.getInt(1) != 1) throw new IOException("Versão do banco incompatível com este servidor.");
            return true;
        } catch (SQLException e) {
            if ("42P01".equals(e.getSQLState()) || "3F000".equals(e.getSQLState())) return false;
            throw e;
        }
    }
    @Override public boolean shared() { return true; }
    @Override public String kind() { return "postgresql"; }
    private IOException failure(SQLException e) {
        // Mensagem SQL pode conter dados ou parâmetros: só o SQLSTATE é exposto no log do servidor.
        return new IOException("PostgreSQL indisponível ou operação recusada (SQLSTATE " + e.getSQLState() + ").");
    }
    @Override public synchronized State load() throws IOException {
        try (var connection = config.connect()) {
            connection.setTransactionIsolation(Connection.TRANSACTION_REPEATABLE_READ);
            connection.setReadOnly(true); connection.setAutoCommit(false);
            long nextRevision;
            var accounts = new ArrayList<Account>();
            var posts = new ArrayList<Post>();
            var comments = new HashMap<String, List<Comment>>();
            var likes = new HashMap<String, Set<String>>();
            try (var sql = connection.createStatement()) {
                try (var r = sql.executeQuery("SELECT version FROM leonida_private.revision WHERE id=1")) {
                    if (!r.next()) throw new IOException("Revisão do banco ausente."); nextRevision = r.getLong(1);
                }
                try (var r = sql.executeQuery("SELECT id,handle,name,salt,password_hash FROM leonida_private.accounts ORDER BY id")) {
                    while (r.next()) accounts.add(new Account(r.getString(1), r.getString(2), r.getString(3), r.getString(4), r.getString(5)));
                }
                try (var r = sql.executeQuery("SELECT id,post_id,author_id,body,spoiler,created_at FROM leonida_private.comments ORDER BY created_at,id")) {
                    while (r.next()) comments.computeIfAbsent(r.getString(2), key -> new ArrayList<>()).add(
                        new Comment(r.getString(1), r.getString(3), r.getString(4), r.getBoolean(5), r.getObject(6, OffsetDateTime.class).toInstant().toString()));
                }
                try (var r = sql.executeQuery("SELECT post_id,account_id FROM leonida_private.likes")) {
                    while (r.next()) likes.computeIfAbsent(r.getString(1), key -> new HashSet<>()).add(r.getString(2));
                }
                try (var r = sql.executeQuery("SELECT id,author_id,body,topic,spoiler,created_at FROM leonida_private.posts ORDER BY created_at,id")) {
                    while (r.next()) posts.add(new Post(r.getString(1), r.getString(2), r.getString(3), r.getString(4), r.getBoolean(5),
                        r.getObject(6, OffsetDateTime.class).toInstant().toString(), likes.getOrDefault(r.getString(1), Set.of()), comments.getOrDefault(r.getString(1), List.of())));
                }
            }
            connection.commit(); baseline = new State(accounts, posts); revision = nextRevision; return baseline;
        } catch (SQLException e) { throw failure(e); }
    }
    @Override public synchronized void save(State next) throws IOException {
        if (baseline == null) throw new IOException("Leia o estado do banco antes de gravar.");
        try (var connection = config.connect()) {
            connection.setAutoCommit(false);
            try {
                try (var sql = connection.prepareStatement("SELECT version FROM leonida_private.revision WHERE id=1 FOR UPDATE"); var r = sql.executeQuery()) {
                    if (!r.next() || r.getLong(1) != revision) throw new Conflict();
                }
                var oldAccounts = index(baseline.accounts(), Account::id);
                for (var a : next.accounts()) {
                    var old = oldAccounts.get(a.id());
                    if (old != null && !old.equals(a)) throw new IOException("Alteração de credenciais não suportada por esta versão.");
                    if (old == null) execute(connection, "INSERT INTO leonida_private.accounts(id,handle,name,salt,password_hash) VALUES (?,?,?,?,?)", a.id(), a.handle(), a.name(), a.salt(), a.hash());
                }
                if (next.accounts().size() < baseline.accounts().size()) throw new IOException("Exclusão de contas não suportada por esta versão.");
                var oldPosts = index(baseline.posts(), Post::id); var newPosts = index(next.posts(), Post::id);
                for (var p : baseline.posts()) if (!newPosts.containsKey(p.id()))
                    execute(connection, "DELETE FROM leonida_private.posts WHERE id=?", p.id());
                for (var p : next.posts()) {
                    Post old = oldPosts.get(p.id());
                    if (old == null) execute(connection, "INSERT INTO leonida_private.posts(id,author_id,body,topic,spoiler,created_at) VALUES (?,?,?,?,?,?)",
                        p.id(), p.authorId(), p.body(), p.topic(), p.spoiler(), OffsetDateTime.parse(p.createdAt()));
                    else if (!sameContent(old, p)) throw new IOException("Edição de publicações não suportada por esta versão.");
                    if (old != null && old.equals(p)) continue;
                    Set<String> previousLikes = old == null ? Set.of() : old.likes();
                    for (var id : previousLikes) if (!p.likes().contains(id)) execute(connection, "DELETE FROM leonida_private.likes WHERE post_id=? AND account_id=?", p.id(), id);
                    for (var id : p.likes()) if (!previousLikes.contains(id)) execute(connection, "INSERT INTO leonida_private.likes(post_id,account_id) VALUES (?,?)", p.id(), id);
                    var oldComments = old == null ? Map.<String, Comment>of() : index(old.comments(), Comment::id);
                    var newComments = index(p.comments(), Comment::id);
                    for (var c : oldComments.values()) if (!newComments.containsKey(c.id())) execute(connection, "DELETE FROM leonida_private.comments WHERE id=? AND post_id=?", c.id(), p.id());
                    for (var c : p.comments()) {
                        var previous = oldComments.get(c.id());
                        if (previous != null && !previous.equals(c)) throw new IOException("Edição de comentários não suportada por esta versão.");
                        if (previous == null) execute(connection, "INSERT INTO leonida_private.comments(id,post_id,author_id,body,spoiler,created_at) VALUES (?,?,?,?,?,?)",
                            c.id(), p.id(), c.authorId(), c.body(), c.spoiler(), OffsetDateTime.parse(c.createdAt()));
                    }
                }
                execute(connection, "UPDATE leonida_private.revision SET version=version+1 WHERE id=1");
                connection.commit(); baseline = next; revision++;
            } catch (SQLException | IOException | RuntimeException e) {
                connection.rollback(); throw e;
            }
        } catch (SQLException e) { throw failure(e); }
    }
    private boolean sameContent(Post a, Post b) {
        return a.authorId().equals(b.authorId()) && a.body().equals(b.body()) && a.topic().equals(b.topic())
            && a.spoiler() == b.spoiler() && a.createdAt().equals(b.createdAt());
    }
    private <T> Map<String, T> index(List<T> values, Function<T, String> key) {
        return values.stream().collect(Collectors.toMap(key, Function.identity()));
    }
    private void execute(Connection connection, String sql, Object... args) throws SQLException {
        try (var query = connection.prepareStatement(sql)) {
            for (int i = 0; i < args.length; i++) query.setObject(i + 1, args[i]);
            query.executeUpdate();
        }
    }
}
