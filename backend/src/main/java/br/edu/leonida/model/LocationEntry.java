package br.edu.leonida.model;

import java.util.List;

public final class LocationEntry extends WikiEntry {
    private final int mapX, mapY;

    public LocationEntry(String id, String title, String subtitle, String description, String image,
                         int mapX, int mapY, List<String> paragraphs) {
        super(id, title, subtitle, description, image, Category.LUGARES, false, paragraphs,
              "https://blog.playstation.com/2026/11/18/grand-theft-auto-vi-launches-tomorrow-november-19/", "PlayStation Blog · Apresentação de Leonida");
        if (mapX < 0 || mapX > 100 || mapY < 0 || mapY > 100)
            throw new IllegalArgumentException("Coordenadas do diagrama devem estar entre 0 e 100");
        this.mapX = mapX; this.mapY = mapY;
    }
    public int getMapX() { return mapX; }
    public int getMapY() { return mapY; }
    @Override public String getBadge() { return "Região de Leonida"; }
}
