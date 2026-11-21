package br.edu.leonida.model;

import java.util.List;

/** Composição: um artigo possui seções, e cada seção protege suas listas. */
public record ArticleSection(String title, List<String> paragraphs, List<String> bullets) {
    public ArticleSection {
        if (title == null || title.isBlank()) throw new IllegalArgumentException("Título de seção obrigatório");
        paragraphs = List.copyOf(paragraphs);
        bullets = List.copyOf(bullets);
    }
}
