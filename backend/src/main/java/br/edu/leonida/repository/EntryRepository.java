package br.edu.leonida.repository;

import br.edu.leonida.model.WikiEntry;
import java.util.List;
import java.util.Optional;

public interface EntryRepository {
    List<WikiEntry> findAll();
    Optional<WikiEntry> findById(String id);
}
