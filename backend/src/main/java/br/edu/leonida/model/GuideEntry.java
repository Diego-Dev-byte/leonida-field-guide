package br.edu.leonida.model;

import java.util.List;

public final class GuideEntry extends WikiEntry {
    private final int readingMinutes;

    public GuideEntry(String id, String title, String subtitle, String description, String image,
                      Category category, int readingMinutes, List<String> paragraphs, String source, String sourceLabel) {
        super(id, title, subtitle, description, image, category, false, paragraphs, source, sourceLabel);
        if (category != Category.DICAS && category != Category.CURIOSIDADES)
            throw new IllegalArgumentException("Guia deve ser dica ou curiosidade");
        if (readingMinutes < 1) throw new IllegalArgumentException("Tempo de leitura inválido");
        this.readingMinutes = readingMinutes;
    }
    public int getReadingMinutes() { return readingMinutes; }
    @Override public String getBadge() { return getCategory() == Category.DICAS ? "Dica editorial" : "Contexto oficial"; }
}
