package br.edu.leonida.community;

import br.edu.leonida.community.CommunityStore.*;
import br.edu.leonida.http.Json;
import java.io.IOException;
import java.security.*;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

/** Regras compartilhadas: identidade vem da sessão, nunca do formulário de publicação. */
public final class CommunityService {
    public static final Set<String> TOPICS = Set.of("experiencias", "dicas", "duvidas", "fotografia");
    private final CommunityRepository store;
    private State state;
    private record Session(String accountId, Instant expires) { }
    private final Map<String, Session> sessions = new HashMap<>();
    public static final class Failure extends RuntimeException {
        public final int status;
        public Failure(int status, String message) { super(message); this.status = status; }
    }
    public record Login(String token, String user) { }
    public CommunityService(CommunityRepository store) throws IOException { this.store = store; state = store.load(); }
    private void refresh() throws IOException { if (store.shared()) state = store.load(); }
    private String text(String value, int min, int max, String label) {
        String s = value == null ? "" : value.strip();
        if (s.length() < min || s.length() > max || s.indexOf('\0') >= 0)
            throw new Failure(400, label + ": use de " + min + " a " + max + " caracteres.");
        return s;
    }
    private String hash(String password, String salt) {
        var spec = new PBEKeySpec(password.toCharArray(), Base64.getDecoder().decode(salt), 210000, 256);
        try { return Base64.getEncoder().encodeToString(SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded()); }
        catch (GeneralSecurityException e) { throw new IllegalStateException(e); }
        finally { spec.clearPassword(); }
    }
    private void commit(List<Account> accounts, List<Post> posts) throws IOException {
        var next = new State(accounts, posts); store.save(next); state = next;
    }
    public synchronized Login authenticate(boolean register, Map<String, String> form) throws IOException {
        refresh();
        String handle = text(form.get("handle"), 3, 24, "Usuário").toLowerCase(Locale.ROOT);
        if (!handle.matches("[a-z0-9_]+")) throw new Failure(400, "Usuário aceita letras sem acento, números e sublinhado.");
        String password = form.getOrDefault("password", "");
        if (password.length() < 8 || password.length() > 128) throw new Failure(400, "Senha deve ter de 8 a 128 caracteres.");
        Account account = state.accounts().stream().filter(a -> a.handle().equals(handle)).findFirst().orElse(null);
        if (register) {
            if (account != null) throw new Failure(409, "Este usuário já está em uso.");
            if (state.accounts().size() >= 10000) throw new Failure(409, "Limite de contas desta instalação atingido.");
            byte[] salt = new byte[16]; new SecureRandom().nextBytes(salt);
            String encoded = Base64.getEncoder().encodeToString(salt);
            account = new Account(UUID.randomUUID().toString(), handle, text(form.get("name"), 2, 40, "Nome"), encoded, hash(password, encoded));
            var accounts = new ArrayList<>(state.accounts()); accounts.add(account); commit(accounts, state.posts());
        } else {
            // Mesmo trabalho criptográfico para usuário existente e ausente.
            String salt = account == null ? Base64.getEncoder().encodeToString(new byte[16]) : account.salt();
            String candidate = hash(password, salt);
            if (account == null || !MessageDigest.isEqual(candidate.getBytes(java.nio.charset.StandardCharsets.UTF_8), account.hash().getBytes(java.nio.charset.StandardCharsets.UTF_8)))
                throw new Failure(401, "Usuário ou senha incorretos.");
        }
        sessions.entrySet().removeIf(e -> e.getValue().expires().isBefore(Instant.now()));
        if (sessions.size() >= 10000) throw new Failure(429, "Muitas sessões ativas. Tente mais tarde.");
        String token = UUID.randomUUID() + "-" + UUID.randomUUID();
        sessions.put(token, new Session(account.id(), Instant.now().plusSeconds(86400)));
        return new Login(token, user(account));
    }
    private Account account(String token, boolean required) {
        Session session = sessions.get(token);
        if (session != null && session.expires().isAfter(Instant.now()))
            return state.accounts().stream().filter(a -> a.id().equals(session.accountId())).findFirst().orElseThrow();
        if (required) throw new Failure(401, "Entre na sua conta para participar.");
        return null;
    }
    public synchronized String me(String token) throws IOException { refresh(); var a = account(token, false); return a == null ? "null" : user(a); }
    public synchronized void logout(String token) { sessions.remove(token); }
    private String user(Account a) { return "{\"id\":" + Json.quote(a.id()) + ",\"handle\":" + Json.quote(a.handle()) + ",\"name\":" + Json.quote(a.name()) + "}"; }
    private String author(String id) { return user(state.accounts().stream().filter(a -> a.id().equals(id)).findFirst().orElseThrow()); }
    private Post post(String id) { return state.posts().stream().filter(p -> p.id().equals(id)).findFirst().orElseThrow(() -> new Failure(404, "Publicação não encontrada.")); }
    public synchronized String feed(String token, boolean spoilers) throws IOException {
        refresh();
        Account viewer = account(token, false);
        return state.posts().reversed().stream().filter(p -> spoilers || !p.spoiler()).map(p -> json(p, viewer, spoilers)).collect(Collectors.joining(",", "[", "]"));
    }
    private String json(Post p, Account viewer, boolean spoilers) {
        String comments = p.comments().stream().filter(c -> spoilers || !c.spoiler()).map(c ->
            "{\"id\":" + Json.quote(c.id()) + ",\"author\":" + author(c.authorId()) + ",\"body\":" + Json.quote(c.body())
            + ",\"spoiler\":" + c.spoiler() + ",\"createdAt\":" + Json.quote(c.createdAt()) + "}").collect(Collectors.joining(",", "[", "]"));
        return "{\"id\":" + Json.quote(p.id()) + ",\"author\":" + author(p.authorId()) + ",\"body\":" + Json.quote(p.body())
            + ",\"topic\":" + Json.quote(p.topic()) + ",\"spoiler\":" + p.spoiler() + ",\"createdAt\":" + Json.quote(p.createdAt())
            + ",\"likeCount\":" + p.likes().size() + ",\"liked\":" + (viewer != null && p.likes().contains(viewer.id())) + ",\"comments\":" + comments + "}";
    }
    public synchronized void publish(String token, Map<String, String> form) throws IOException {
        refresh();
        Account a = account(token, true);
        String topic = form.getOrDefault("topic", "experiencias");
        if (!TOPICS.contains(topic)) throw new Failure(400, "Tema inválido.");
        if (state.posts().size() >= 10000) throw new Failure(409, "Limite de publicações desta instalação atingido.");
        var posts = new ArrayList<>(state.posts());
        posts.add(new Post(UUID.randomUUID().toString(), a.id(), text(form.get("body"), 1, 4000, "Publicação"), topic,
            "true".equals(form.get("spoiler")), Instant.now().toString(), Set.of(), List.of()));
        commit(state.accounts(), posts);
    }
    public synchronized void interact(String token, String id, String action, Map<String, String> form) throws IOException {
        refresh();
        Account a = account(token, true); Post p = post(id);
        var posts = new ArrayList<>(state.posts()); int index = posts.indexOf(p);
        var likes = new HashSet<>(p.likes()); var comments = new ArrayList<>(p.comments());
        switch (action) {
            case "like" -> { if (!likes.remove(a.id())) likes.add(a.id()); }
            case "comment" -> {
                if (comments.size() >= 200) throw new Failure(409, "Esta conversa atingiu 200 comentários.");
                comments.add(new Comment(UUID.randomUUID().toString(), a.id(), text(form.get("body"), 1, 1000, "Comentário"),
                    "true".equals(form.get("spoiler")), Instant.now().toString()));
            }
            case "delete" -> {
                if (!p.authorId().equals(a.id())) throw new Failure(403, "Você só pode excluir suas publicações.");
                posts.remove(index); commit(state.accounts(), posts); return;
            }
            case "delete-comment" -> {
                var c = comments.stream().filter(v -> v.id().equals(form.get("commentId"))).findFirst().orElseThrow(() -> new Failure(404, "Comentário não encontrado."));
                if (!c.authorId().equals(a.id())) throw new Failure(403, "Você só pode excluir seus comentários.");
                comments.remove(c);
            }
            default -> throw new Failure(404, "Ação não encontrada.");
        }
        posts.set(index, new Post(p.id(), p.authorId(), p.body(), p.topic(), p.spoiler(), p.createdAt(), likes, comments));
        commit(state.accounts(), posts);
    }
}
