-- Schema privado: não expor estas tabelas pela Data API do Supabase.
CREATE SCHEMA IF NOT EXISTS leonida_private;
REVOKE ALL ON SCHEMA leonida_private FROM PUBLIC;
CREATE TABLE IF NOT EXISTS leonida_private.revision (
    id integer PRIMARY KEY CHECK (id = 1),
    version bigint NOT NULL DEFAULT 0,
    schema_version integer NOT NULL DEFAULT 1
);
INSERT INTO leonida_private.revision (id) VALUES (1) ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS leonida_private.accounts (
    id text PRIMARY KEY,
    handle varchar(24) UNIQUE NOT NULL CHECK (handle ~ '^[a-z0-9_]{3,24}$'),
    name varchar(40) NOT NULL CHECK (char_length(name) BETWEEN 2 AND 40),
    salt text NOT NULL,
    password_hash text NOT NULL
);
CREATE TABLE IF NOT EXISTS leonida_private.posts (
    id text PRIMARY KEY,
    author_id text NOT NULL REFERENCES leonida_private.accounts(id),
    body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4000),
    topic text NOT NULL CHECK (topic IN ('experiencias','dicas','duvidas','fotografia')),
    spoiler boolean NOT NULL,
    created_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS posts_recent ON leonida_private.posts(created_at DESC, id);
CREATE TABLE IF NOT EXISTS leonida_private.comments (
    id text PRIMARY KEY,
    post_id text NOT NULL REFERENCES leonida_private.posts(id) ON DELETE CASCADE,
    author_id text NOT NULL REFERENCES leonida_private.accounts(id),
    body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1000),
    spoiler boolean NOT NULL,
    created_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS comments_post ON leonida_private.comments(post_id, created_at, id);
CREATE TABLE IF NOT EXISTS leonida_private.likes (
    post_id text NOT NULL REFERENCES leonida_private.posts(id) ON DELETE CASCADE,
    account_id text NOT NULL REFERENCES leonida_private.accounts(id),
    PRIMARY KEY (post_id, account_id)
);
-- Defesa adicional: acesso só pelo Java com credencial de banco, sem políticas públicas.
ALTER TABLE leonida_private.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE leonida_private.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE leonida_private.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE leonida_private.likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE leonida_private.revision ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA leonida_private FROM PUBLIC;
