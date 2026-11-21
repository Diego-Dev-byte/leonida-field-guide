package br.edu.leonida.service;

import br.edu.leonida.model.*;
import br.edu.leonida.repository.EntryRepository;
import java.text.Normalizer;
import java.util.*;

public final class CatalogService {
    private final EntryRepository repository;
    public CatalogService(EntryRepository repository) { this.repository = Objects.requireNonNull(repository); }
    public List<WikiEntry> search(String query, Category category, boolean includeSpoilers) {
        String term = normalize(query);
        String[] terms = term.split("\\s+");
        return repository.findAll().stream()
            .filter(e -> includeSpoilers || !e.isSpoiler())
            .filter(e -> category == null || e.getCategory() == category)
            .filter(e -> Arrays.stream(terms).allMatch(word -> normalize(e.getSearchText()).contains(word)))
            .toList();
    }
    public Optional<WikiEntry> findById(String id, boolean includeSpoilers) {
        return repository.findById(id).filter(e -> includeSpoilers || !e.isSpoiler());
    }
    private static String normalize(String value) {
        return Normalizer.normalize(Objects.requireNonNullElse(value, ""), Normalizer.Form.NFD)
            .replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT).strip();
    }
}
