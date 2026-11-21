package br.edu.leonida.model;

import java.util.List;

/** Artigo aprofundado: especializa o verbete com seções e conexões de leitura. */
public final class ArticleEntry extends WikiEntry {
    private final List<ArticleSection> sections;
    private final List<String> tags, relatedIds;
    private final int readingMinutes;
    private final boolean editorial;

    public ArticleEntry(String id, String title, String subtitle, String description, String image,
                        Category category, List<String> introduction, List<ArticleSection> sections,
                        List<String> tags, List<String> relatedIds, int readingMinutes,
                        boolean editorial, String source, String sourceLabel) {
        super(id, title, subtitle, description, image, category, false, introduction, source, sourceLabel);
        if (sections.isEmpty() || readingMinutes < 1) throw new IllegalArgumentException("Artigo incompleto");
        this.sections = List.copyOf(sections); this.tags = List.copyOf(tags);
        this.relatedIds = List.copyOf(relatedIds); this.readingMinutes = readingMinutes;
        this.editorial = editorial;
    }
    public List<ArticleSection> getSections() { return sections; }
    public List<String> getTags() { return tags; }
    public List<String> getRelatedIds() { return relatedIds; }
    public int getReadingMinutes() { return readingMinutes; }
    public boolean isEditorial() { return editorial; }
    @Override public String getBadge() { return editorial ? "Guia da comunidade" : "Guia com fonte oficial"; }
    @Override public String getSearchText() {
        return super.getSearchText() + " " + String.join(" ", tags) + " " + sections.stream()
            .map(s -> s.title() + " " + String.join(" ", s.paragraphs()) + " " + String.join(" ", s.bullets()))
            .collect(java.util.stream.Collectors.joining(" "));
    }
}
