package ci.moncabinet.modules.assistant;

import ci.moncabinet.core.common.BusinessException;
import ci.moncabinet.modules.assistant.dto.AssistantDtos.ChatAction;
import ci.moncabinet.modules.assistant.service.ConversationContextService;
import ci.moncabinet.modules.assistant.service.GroqClientService;
import ci.moncabinet.modules.assistant.service.MonCabinetKnowledgeService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class AssistantModuleTest {

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final MonCabinetKnowledgeService knowledgeService = new MonCabinetKnowledgeService(objectMapper);
    private final ConversationContextService contextService = new ConversationContextService();

    @Test
    void loadsRealRoutesAndFiltersInventedRoutes() {
        assertThat(knowledgeService.isAllowedRoute("/")).isTrue();
        assertThat(knowledgeService.isAllowedRoute("/inscription-cabinet")).isTrue();
        assertThat(knowledgeService.isAllowedRoute("/suivi-dossier")).isTrue();
        assertThat(knowledgeService.isAllowedRoute("/connexion")).isTrue();
        assertThat(knowledgeService.isAllowedRoute("/fake-invented-route")).isFalse();

        List<ChatAction> sanitized = knowledgeService.sanitizeActions(List.of(
                new ChatAction("Inscrire mon cabinet", "NAVIGATE", "/inscription-cabinet"),
                new ChatAction("Page fictive", "NAVIGATE", "/admin/secret")
        ));

        assertThat(sanitized).hasSize(1);
        assertThat(sanitized.getFirst().route()).isEqualTo("/inscription-cabinet");
    }

    @Test
    void conversationHistoryIsBoundedAndResettable() {
        String id = contextService.normalizeConversationId("conv-test-12345");
        for (int i = 0; i < 10; i++) {
            contextService.appendTurn(id, "Q" + i, "R" + i);
        }
        assertThat(contextService.getHistory(id)).hasSize(12);

        contextService.reset(id);
        assertThat(contextService.getHistory(id)).isEmpty();
    }

    @Test
    void returns503WhenGroqApiKeyIsMissing() {
        GroqClientService service = new GroqClientService(
                objectMapper,
                knowledgeService,
                contextService,
                "",
                "https://api.groq.com/openai/v1/chat/completions",
                "openai/gpt-oss-120b",
                10
        );

        assertThatThrownBy(() -> service.ask(null, "Bonjour", "/", "VISITOR"))
                .isInstanceOf(BusinessException.class)
                .extracting(ex -> ((BusinessException) ex).getStatus())
                .isEqualTo(HttpStatus.SERVICE_UNAVAILABLE);
    }

    @Test
    void systemPromptContainsRealPricingAndDocuments() {
        String prompt = knowledgeService.buildSystemPrompt("/inscription-cabinet", "VISITOR");
        assertThat(prompt)
                .contains("30000")
                .contains("350000")
                .contains("ARRETE_OUVERTURE")
                .contains("/inscription-cabinet")
                .contains("VISITOR");
    }
}
