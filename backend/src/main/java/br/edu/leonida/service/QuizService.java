package br.edu.leonida.service;

import br.edu.leonida.model.QuizQuestion;
import java.util.List;
import java.util.Optional;

/** O gabarito é avaliado pelo Java; o GET de perguntas não o expõe. */
public final class QuizService {
    private final List<QuizQuestion> questions = List.of(
        new QuizQuestion("q-keys", "regioes", "Qual parada está associada a um arquipélago?", List.of("Ambrosia", "Leonida Keys", "Vice City"), 1, "Leonida Keys é a referência costeira da pergunta. Consulte o verbete para relacionar a informação a um exercício de observação.", "leonida-keys"),
        new QuizQuestion("q-grass", "regioes", "Mangues e jacarés aparecem na apresentação de qual região?", List.of("Grassrivers", "Mount Kalaga", "Ambrosia"), 0, "A apresentação associa esses elementos a Grassrivers. Isso não equivale a coordenadas ou garantia de encontro no jogo.", "grassrivers"),
        new QuizQuestion("q-ambrosia", "regioes", "A referência à Allied Crystal ajuda a reconhecer qual região?", List.of("Leonida Keys", "Port Gellhorn", "Ambrosia"), 2, "Essa referência aparece na descrição de Ambrosia. No atlas, o aprofundamento propõe observar a escala da paisagem construída.", "ambrosia"),
        new QuizQuestion("q-map", "regioes", "O atlas do Leonida serve para quê?", List.of("Calcular o menor trajeto", "Comparar destinos num diagrama ilustrativo", "Encontrar coordenadas exatas"), 1, "O atlas organiza regiões para consulta. Posições e distâncias são ilustrativas; o planejador guarda uma ordem escolhida por você.", "atlas-observacao"),
        new QuizQuestion("q-duo", "personagens", "Quais nomes formam a dupla protagonista apresentada?", List.of("Jason e Lucia", "Cal e Raul", "Boobie e Brian"), 0, "Jason Duval e Lucia Caminos são os protagonistas. O laboratório de conexões usa apenas informações de apresentação.", "lucia"),
        new QuizQuestion("q-dimez", "personagens", "Bae-Luxe e Roxy formam qual dupla?", List.of("Only Raw", "Real Dimez", "Leonida Keys"), 1, "Real Dimez é o nome da dupla. Only Raw Records é uma referência musical distinta, e Leonida Keys é uma região.", "real-dimez"),
        new QuizQuestion("q-cal", "personagens", "Cal Hampton é apresentado como amigo de quem?", List.of("Raul", "Boobie", "Jason"), 2, "A apresentação oficial relaciona Cal a Jason. Uma conexão inicial não revela acontecimentos posteriores da história.", "cal"),
        new QuizQuestion("q-context", "personagens", "Uma ocupação no perfil confirma uma missão jogável específica?", List.of("Sempre", "Não, precisa de evidência própria", "Só se o personagem for secundário"), 1, "Perfil e mecânica são afirmações diferentes. A wiki evita converter uma descrição de personagem em instrução de gameplay sem fonte.", "checagem-rumores"),
        new QuizQuestion("q-ui", "guias", "Em qual categoria o guia oficial reúne ajustes de texto e legendas?", List.of("UI", "Account", "Audio Setup"), 0, "A documentação de configurações reúne esses ajustes em UI. O guia propõe testar a leitura na sua distância habitual.", "texto-legendas"),
        new QuizQuestion("q-test", "guias", "Qual método permite comparar melhor um ajuste de controle?", List.of("Mudar tudo de uma vez", "Copiar números sem testar", "Alterar uma opção e repetir a situação"), 2, "Mudar uma variável por vez mantém uma referência. Esta é uma recomendação editorial de teste, não uma regra do jogo.", "controles"),
        new QuizQuestion("q-save", "guias", "Marcar uma visita no caderno altera o save do console?", List.of("Sim, automaticamente", "Não, é um registro local do site", "Só depois do quiz"), 1, "A wiki não se conecta ao console. Visitas, notas e leituras são registros pessoais do navegador; a exportação permite guardar uma cópia.", "retomada"),
        new QuizQuestion("q-rumor", "guias", "Uma cena isolada de trailer demonstra uma regra universal de gameplay?", List.of("Não, o contexto e a evidência importam", "Sim, sem exceções", "Sim, se o vídeo for popular"), 0, "O que uma cena mostra não determina todas as condições de uma mecânica. Mantenha interpretação e informação verificada separadas.", "checagem-rumores")
    );
    public List<QuizQuestion> findAll(String topic) {
        if (topic != null && !List.of("regioes", "personagens", "guias").contains(topic)) throw new IllegalArgumentException("Tema inválido");
        return questions.stream().filter(q -> topic == null || q.topic().equals(topic)).toList();
    }
    public Optional<QuizQuestion> findById(String id) { return questions.stream().filter(q -> q.id().equals(id)).findFirst(); }
}
