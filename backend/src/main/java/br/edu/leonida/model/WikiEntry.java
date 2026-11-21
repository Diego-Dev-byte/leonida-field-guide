package br.edu.leonida.model;

import java.util.List;
import java.util.Objects;

/** Classe base: protege seu estado e exige uma especialização para cada conteúdo. */
public abstract class WikiEntry {
    private final String id, title, subtitle, description, image, source, sourceLabel;
    private final Category category;
    private final boolean spoiler;
    private final List<String> paragraphs;

    protected WikiEntry(String id, String title, String subtitle, String description,
                        String image, Category category, boolean spoiler,
                        List<String> paragraphs, String source, String sourceLabel) {
        this.id = requireText(id); this.title = requireText(title);
        this.subtitle = requireText(subtitle); this.description = requireText(description);
        this.image = requireText(image); this.category = Objects.requireNonNull(category);
        this.spoiler = spoiler; this.paragraphs = List.copyOf(paragraphs);
        this.source = requireText(source); this.sourceLabel = requireText(sourceLabel);
    }

    private static String requireText(String value) {
        if (value == null || value.isBlank()) throw new IllegalArgumentException("Texto obrigatório");
        return value;
    }

    public String getId() { return id; }
    public String getTitle() { return title; }
    public String getSubtitle() { return subtitle; }
    public String getDescription() { return description; }
    public String getImage() { return image; }
    public Category getCategory() { return category; }
    public boolean isSpoiler() { return spoiler; }
    public List<String> getParagraphs() { return paragraphs; }
    public String getSource() { return source; }
    public String getSourceLabel() { return sourceLabel; }
    public String getSearchText() {
        return title + " " + subtitle + " " + description + " " + String.join(" ", paragraphs);
    }
    public abstract String getBadge();
}
