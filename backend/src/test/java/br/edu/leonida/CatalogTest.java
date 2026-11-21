package br.edu.leonida;

import br.edu.leonida.model.*;
import br.edu.leonida.repository.*;
import br.edu.leonida.service.CatalogService;
import br.edu.leonida.service.QuizService;
import br.edu.leonida.http.Json;
import java.util.List;

/** Testes executáveis com o JDK, sem dependências de framework. */
public final class CatalogTest {
    private static int checks = 0;
    private static void check(boolean condition, String message) {
        checks++;
        if (!condition) throw new AssertionError(message);
    }
    public static void main(String[] args) {
        var repository = new InMemoryEntryRepository();
        var service = new CatalogService(repository);
        check(service.search("", null, true).size() == 37, "Catálogo ampliado completo");
        check(service.search("", null, false).size() == 36, "Proteção de spoilers na listagem");
        check(service.findById("brian", false).isEmpty(), "Proteção de spoilers no detalhe");
        check(service.findById("brian", true).isPresent(), "Liberação explícita de spoiler");
        check(service.findById("inexistente", true).isEmpty(), "Verbete ausente");
        check(service.search("  LÚCIA ", Category.PERSONAGENS, false).stream().anyMatch(e -> e.getId().equals("lucia")), "Busca normaliza acentos e espaços");
        check(service.search("Lucia", Category.LUGARES, true).isEmpty(), "Filtro de categoria");
        check(service.search("", Category.LUGARES, false).size() == 6, "Regiões");
        check(service.search(null, null, false).size() == 36, "Busca nula");
        check(repository.findById("lucia").orElseThrow().getBadge().equals("Perfil oficial"), "Polimorfismo personagem");
        check(repository.findById("vice-city").orElseThrow().getBadge().equals("Região de Leonida"), "Polimorfismo lugar");
        check(repository.findById("foto").orElseThrow().getBadge().equals("Dica editorial"), "Polimorfismo guia");
        check(Json.quote("\"\\\n\t\u0001").equals("\"\\\"\\\\\\n\\t\\u0001\""), "Escape seguro de JSON");
        check(Json.entry(repository.findById("vice-city").orElseThrow()).contains("\"mapX\":72"), "Coordenadas no JSON");
        check(Json.entry(repository.findById("foto").orElseThrow()).contains("\"readingMinutes\":2"), "Tempo de leitura no JSON");
        try { repository.findAll().clear(); throw new AssertionError("Lista deveria ser imutável"); }
        catch (UnsupportedOperationException expected) { checks++; }
        try { new LocationEntry("x", "X", "X", "X", "x.jpg", 101, 0, List.of()); throw new AssertionError("Coordenada inválida aceita"); }
        catch (IllegalArgumentException expected) { checks++; }
        check(service.search("movimento câmera", Category.DICAS, false).stream().anyMatch(e -> e.getId().equals("camera-conforto")), "Busca em seções com múltiplos termos");
        check(service.search("sessão curta", Category.DICAS, false).stream().anyMatch(e -> e.getId().equals("sessao-30")), "Busca em tags");
        var article = (ArticleEntry) repository.findById("texto-legendas").orElseThrow();
        check(article.getSections().size() == 3 && article.getBadge().equals("Guia com fonte oficial"), "Composição e polimorfismo de artigo");
        check(Json.entry(article).contains("\"sections\":") && Json.entry(article).contains("\"relatedIds\":"), "Artigo completo no JSON");
        for (var entry : repository.findAll()) if (entry instanceof ArticleEntry a) {
            check(a.getRelatedIds().stream().allMatch(id -> repository.findById(id).isPresent()), "Links relacionados válidos: " + a.getId());
        }
        var quiz = new QuizService();
        check(quiz.findAll(null).size() == 12 && quiz.findAll("guias").size() == 4, "Temas do quiz");
        var question = quiz.findById("q-keys").orElseThrow();
        check(question.isCorrect(1) && !question.isCorrect(0), "Avaliação de resposta correta e incorreta");
        check(!Json.quiz(quiz.findAll(null), false).contains("correctIndex"), "API não entrega gabarito antes da resposta");
        check(Json.quiz(quiz.findAll(null), true).contains("correctIndex"), "Exportação do quiz permite contingência");
        check(Json.quizResult(question, 0).contains("\"correct\":false"), "Explicação de resposta incorreta");
        try { question.isCorrect(-1); throw new AssertionError("Índice inválido aceito"); }
        catch (IllegalArgumentException expected) { checks++; }
        try { quiz.findAll("invalido"); throw new AssertionError("Tema inválido aceito"); }
        catch (IllegalArgumentException expected) { checks++; }
        try { question.options().clear(); throw new AssertionError("Alternativas deveriam ser imutáveis"); }
        catch (UnsupportedOperationException expected) { checks++; }
        System.out.println("Java: " + checks + " verificações passaram.");
    }
}
