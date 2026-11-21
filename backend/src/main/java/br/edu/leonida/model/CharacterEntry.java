package br.edu.leonida.model;

import java.util.List;

public final class CharacterEntry extends WikiEntry {
    public CharacterEntry(String id, String title, String subtitle, String description, String image,
                          boolean spoiler, List<String> paragraphs) {
        super(id, title, subtitle, description, image, Category.PERSONAGENS, spoiler, paragraphs,
              "https://www.rockstargames.com/VI/only-in-leonida", "Rockstar · Pessoas e lugares");
    }
    @Override public String getBadge() { return "Perfil oficial"; }
}
