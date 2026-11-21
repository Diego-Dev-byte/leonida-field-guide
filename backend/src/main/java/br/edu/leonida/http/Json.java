package br.edu.leonida.http;

import br.edu.leonida.model.*;
import java.util.List;
import java.util.stream.Collectors;

/** Serializador de saída específico; formulários da comunidade são interpretados separadamente. */
public final class Json {
    private Json() { }
    public static String quote(String value) {
        StringBuilder out = new StringBuilder("\"");
        for (char c : value.toCharArray()) {
            switch (c) {
                case '"' -> out.append("\\\"");
                case '\\' -> out.append("\\\\");
                case '\n' -> out.append("\\n");
                case '\r' -> out.append("\\r");
                case '\t' -> out.append("\\t");
                default -> { if (c < 32) out.append(String.format("\\u%04x", (int)c)); else out.append(c); }
            }
        }
        return out.append('"').toString();
    }
    public static String entries(List<WikiEntry> entries) {
        return entries.stream().map(Json::entry).collect(Collectors.joining(",", "[", "]"));
    }
    public static String strings(List<String> values) {
        return values.stream().map(Json::quote).collect(Collectors.joining(",", "[", "]"));
    }
    public static String quiz(List<QuizQuestion> questions, boolean includeAnswers) {
        return questions.stream().map(q -> "{\"id\":" + quote(q.id()) + ",\"topic\":" + quote(q.topic())
            + ",\"prompt\":" + quote(q.prompt()) + ",\"options\":" + strings(q.options())
            + (includeAnswers ? ",\"correctIndex\":" + q.correctIndex() + ",\"explanation\":" + quote(q.explanation()) + ",\"entryId\":" + quote(q.entryId()) : "")
            + "}").collect(Collectors.joining(",", "[", "]"));
    }
    public static String quizResult(QuizQuestion question, int answerIndex) {
        return "{\"correct\":" + question.isCorrect(answerIndex) + ",\"correctIndex\":" + question.correctIndex()
            + ",\"explanation\":" + quote(question.explanation()) + ",\"entryId\":" + quote(question.entryId()) + "}";
    }
    public static String entry(WikiEntry e) {
        String fields = "\"id\":" + quote(e.getId()) + ",\"title\":" + quote(e.getTitle())
            + ",\"subtitle\":" + quote(e.getSubtitle()) + ",\"description\":" + quote(e.getDescription())
            + ",\"image\":" + quote(e.getImage()) + ",\"category\":" + quote(e.getCategory().name())
            + ",\"spoiler\":" + e.isSpoiler() + ",\"badge\":" + quote(e.getBadge())
            + ",\"source\":" + quote(e.getSource()) + ",\"sourceLabel\":" + quote(e.getSourceLabel())
            + ",\"paragraphs\":" + e.getParagraphs().stream().map(Json::quote).collect(Collectors.joining(",", "[", "]"));
        if (e instanceof LocationEntry location) fields += ",\"mapX\":" + location.getMapX() + ",\"mapY\":" + location.getMapY();
        if (e instanceof GuideEntry guide) fields += ",\"readingMinutes\":" + guide.getReadingMinutes();
        if (e instanceof ArticleEntry article) {
            fields += ",\"readingMinutes\":" + article.getReadingMinutes()
                + ",\"editorial\":" + article.isEditorial()
                + ",\"tags\":" + strings(article.getTags())
                + ",\"relatedIds\":" + strings(article.getRelatedIds())
                + ",\"sections\":" + article.getSections().stream().map(s ->
                    "{\"title\":" + quote(s.title()) + ",\"paragraphs\":" + strings(s.paragraphs())
                    + ",\"bullets\":" + strings(s.bullets()) + "}").collect(Collectors.joining(",", "[", "]"));
        }
        return "{" + fields + "}";
    }
}
