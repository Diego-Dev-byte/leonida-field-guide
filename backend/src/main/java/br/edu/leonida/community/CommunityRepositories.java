package br.edu.leonida.community;

import java.io.IOException;
import java.nio.file.Path;
import java.util.Map;

public final class CommunityRepositories {
    private CommunityRepositories() { }
    public static CommunityRepository fromEnvironment(Map<String, String> env) throws IOException {
        if (!env.getOrDefault("JDBC_DATABASE_URL", "").isBlank())
            return new PostgresCommunityRepository(new DatabaseConfig(env));
        if ("production".equals(env.get("APP_ENV")))
            throw new IllegalArgumentException("Produção exige JDBC_DATABASE_URL. O mural não pode usar disco temporário.");
        return new CommunityStore(Path.of(env.getOrDefault("LEONIDA_COMMUNITY_FILE", "backend/data/community.bin")));
    }
}
