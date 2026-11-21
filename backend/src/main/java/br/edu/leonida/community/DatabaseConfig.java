package br.edu.leonida.community;

import java.sql.*;
import java.util.*;

/** Credenciais só no backend; nunca compõem URL, log ou bundle do React. */
public final class DatabaseConfig {
    private final String url;
    private final Properties properties = new Properties();

    public DatabaseConfig(Map<String, String> env) {
        url = env.getOrDefault("JDBC_DATABASE_URL", "").strip();
        if (!url.matches("jdbc:postgresql://[^/?#@\\s]+/[a-zA-Z0-9_-]+"))
            throw new IllegalArgumentException("JDBC_DATABASE_URL deve ser jdbc:postgresql://HOST:PORT/BANCO, sem senha ou parâmetros.");
        String user = env.getOrDefault("DATABASE_USER", "");
        String password = env.getOrDefault("DATABASE_PASSWORD", "");
        if (user.isBlank() || password.isEmpty()) throw new IllegalArgumentException("Configure DATABASE_USER e DATABASE_PASSWORD no servidor.");
        String mode = env.getOrDefault("DATABASE_SSL_MODE", "verify-full");
        if (!Set.of("verify-full", "disable").contains(mode)) throw new IllegalArgumentException("DATABASE_SSL_MODE aceita verify-full ou disable (somente teste local).");
        if ("production".equals(env.get("APP_ENV")) && !mode.equals("verify-full"))
            throw new IllegalArgumentException("Produção exige validação TLS do PostgreSQL (verify-full).");
        properties.setProperty("user", user); properties.setProperty("password", password);
        properties.setProperty("sslmode", mode);
        String cert = env.getOrDefault("DATABASE_SSL_ROOT_CERT", "");
        if (cert.isBlank()) properties.setProperty("sslfactory", "org.postgresql.ssl.DefaultJavaSSLFactory");
        else properties.setProperty("sslrootcert", cert);
        properties.setProperty("connectTimeout", "8");
        properties.setProperty("socketTimeout", "15");
        properties.setProperty("loginTimeout", "10");
        properties.setProperty("ApplicationName", "leonida-community");
    }
    public Connection connect() throws SQLException { return DriverManager.getConnection(url, properties); }
    @Override public String toString() { return "DatabaseConfig[credenciais protegidas]"; }
}
