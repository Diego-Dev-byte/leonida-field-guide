package br.edu.leonida.model;

import java.util.List;

public record QuizQuestion(String id, String topic, String prompt, List<String> options,
                           int correctIndex, String explanation, String entryId) {
    public QuizQuestion {
        options = List.copyOf(options);
        if (id == null || id.isBlank() || options.size() < 2 || correctIndex < 0 || correctIndex >= options.size())
            throw new IllegalArgumentException("Questão inválida");
    }
    public boolean isCorrect(int answerIndex) {
        if (answerIndex < 0 || answerIndex >= options.size()) throw new IllegalArgumentException("Alternativa inválida");
        return answerIndex == correctIndex;
    }
}
