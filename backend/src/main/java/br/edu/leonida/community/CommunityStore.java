package br.edu.leonida.community;

import java.io.*;
import java.nio.file.*;
import java.util.*;

/** Snapshot tipado, sem desserialização de objetos Java ou dependências externas. */
public final class CommunityStore implements CommunityRepository {
    public record Account(String id, String handle, String name, String salt, String hash) { }
    public record Comment(String id, String authorId, String body, boolean spoiler, String createdAt) { }
    public record Post(String id, String authorId, String body, String topic, boolean spoiler,
                       String createdAt, Set<String> likes, List<Comment> comments) {
        public Post { likes = Set.copyOf(likes); comments = List.copyOf(comments); }
    }
    public record State(List<Account> accounts, List<Post> posts) {
        public State { accounts = List.copyOf(accounts); posts = List.copyOf(posts); }
    }
    private final Path file;
    public CommunityStore(Path file) { this.file = file.toAbsolutePath(); }

    public State load() throws IOException {
        if (!Files.exists(file)) return new State(List.of(), List.of());
        try (var in = new DataInputStream(new BufferedInputStream(Files.newInputStream(file)))) {
            if (in.readInt() != 1) throw new IOException("Formato da comunidade incompatível");
            var accounts = new ArrayList<Account>();
            for (int i = count(in, 10000); i > 0; i--)
                accounts.add(new Account(in.readUTF(), in.readUTF(), in.readUTF(), in.readUTF(), in.readUTF()));
            var posts = new ArrayList<Post>();
            for (int i = count(in, 10000); i > 0; i--) {
                String id = in.readUTF(), author = in.readUTF(), body = in.readUTF(), topic = in.readUTF();
                boolean spoiler = in.readBoolean(); String date = in.readUTF();
                var likes = new HashSet<String>();
                for (int j = count(in, 10000); j > 0; j--) likes.add(in.readUTF());
                var comments = new ArrayList<Comment>();
                for (int j = count(in, 200); j > 0; j--)
                    comments.add(new Comment(in.readUTF(), in.readUTF(), in.readUTF(), in.readBoolean(), in.readUTF()));
                posts.add(new Post(id, author, body, topic, spoiler, date, likes, comments));
            }
            return new State(accounts, posts);
        }
    }
    private int count(DataInputStream in, int max) throws IOException {
        int n = in.readInt(); if (n < 0 || n > max) throw new IOException("Snapshot inválido"); return n;
    }
    public void save(State state) throws IOException {
        Files.createDirectories(file.getParent());
        Path temp = Files.createTempFile(file.getParent(), "community-", ".tmp");
        try {
            try (var out = new DataOutputStream(new BufferedOutputStream(Files.newOutputStream(temp)))) {
                out.writeInt(1); out.writeInt(state.accounts().size());
                for (var a : state.accounts()) {
                    out.writeUTF(a.id()); out.writeUTF(a.handle()); out.writeUTF(a.name()); out.writeUTF(a.salt()); out.writeUTF(a.hash());
                }
                out.writeInt(state.posts().size());
                for (var p : state.posts()) {
                    out.writeUTF(p.id()); out.writeUTF(p.authorId()); out.writeUTF(p.body()); out.writeUTF(p.topic());
                    out.writeBoolean(p.spoiler()); out.writeUTF(p.createdAt()); out.writeInt(p.likes().size());
                    for (var like : p.likes()) out.writeUTF(like);
                    out.writeInt(p.comments().size());
                    for (var c : p.comments()) {
                        out.writeUTF(c.id()); out.writeUTF(c.authorId()); out.writeUTF(c.body());
                        out.writeBoolean(c.spoiler()); out.writeUTF(c.createdAt());
                    }
                }
            }
            // Se o filesystem não permitir troca atômica, a gravação falha sem alterar o estado publicado.
            Files.move(temp, file, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
        } finally { Files.deleteIfExists(temp); }
    }
}
