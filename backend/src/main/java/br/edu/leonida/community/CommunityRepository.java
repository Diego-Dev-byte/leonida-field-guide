package br.edu.leonida.community;

import br.edu.leonida.community.CommunityStore.State;
import java.io.IOException;

/** Contrato de persistência: o domínio funciona com arquivo local ou PostgreSQL. */
public interface CommunityRepository {
    State load() throws IOException;
    void save(State state) throws IOException;
    default boolean shared() { return false; }
    default String kind() { return "file"; }
    final class Conflict extends IOException {
        public Conflict() { super("A comunidade foi atualizada por outra instância. Tente novamente."); }
    }
}
