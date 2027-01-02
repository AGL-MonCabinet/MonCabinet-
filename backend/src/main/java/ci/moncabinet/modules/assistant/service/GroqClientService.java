package ci.moncabinet.modules.assistant.service;

import ci.moncabinet.core.common.BusinessException;
import ci.moncabinet.modules.assistant.dto.AssistantDtos.ChatAction;
import ci.moncabinet.modules.assistant.dto.AssistantDtos.ChatResponse;
import ci.moncabinet.modules.assistant.service.ConversationContextService.ChatMessage;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class GroqClientService {

    private static final Logger log = LoggerFactory.getLogger(GroqClientService.class);

    private final ObjectMapper objectMapper;
    private final MonCabinetKnowledgeService knowledgeService;
    private final ConversationContextService contextService;
    private final HttpClient httpClient;

    private final String apiKey;
    private final String apiUrl;
    private final String model;
    private final int timeoutSeconds;

    public GroqClientService(
            ObjectMapper objectMapper,
            MonCabinetKnowledgeService knowledgeService,
            ConversationContextService contextService,
            @Value("${app.assistant.groq.api-key:}") String apiKey,
            @Value("${app.assistant.groq.api-url:https://api.groq.com/openai/v1/chat/completions}") String apiUrl,
            @Value("${app.assistant.groq.model:openai/gpt-oss-120b}") String model,
            @Value("${app.assistant.groq.timeout-seconds:20}") int timeoutSeconds
    ) {
        this.objectMapper = objectMapper;
        this.knowledgeService = knowledgeService;
        this.contextService = contextService;
        this.apiKey = apiKey != null ? apiKey.trim() : "";
        this.apiUrl = apiUrl.trim();
        this.model = model.trim();
        this.timeoutSeconds = Math.max(5, Math.min(timeoutSeconds, 45));
        this.httpClient = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(Duration.ofSeconds(12))
                .build();
    }

    public ChatResponse ask(String rawConversationId, String rawMessage, String currentPage, String userType) {
        String conversationId = contextService.normalizeConversationId(rawConversationId);
        String userMessage = rawMessage.trim();

        if (apiKey.isEmpty()) {
            log.warn("GROQ_API_KEY absente : l'assistant IA ne peut pas contacter Groq.");
            throw new BusinessException(
                    "ASSISTANT_UNAVAILABLE",
                    "L'assistant IA n'est pas encore configuré sur ce serveur. Veuillez réessayer plus tard ou consulter notre centre d'aide.",
                    HttpStatus.SERVICE_UNAVAILABLE
            );
        }

        List<Map<String, String>> messages = new ArrayList<>();
        messages.add(Map.of("role", "system", "content", knowledgeService.buildSystemPrompt(currentPage, userType)));

        for (ChatMessage msg : contextService.getHistory(conversationId)) {
            messages.add(Map.of("role", msg.role(), "content", msg.content()));
        }
        messages.add(Map.of("role", "user", "content", userMessage));

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("model", model);
        payload.put("messages", messages);
        payload.put("temperature", 0.25);
        payload.put("max_tokens", 700);
        payload.put("response_format", Map.of("type", "json_object"));

        String rawContent = callGroq(payload);
        ParsedAssistantReply parsed = parseReply(rawContent);

        List<ChatAction> safeActions = knowledgeService.sanitizeActions(parsed.actions());
        List<String> safeSuggestions = parsed.suggestions().stream()
                .filter(s -> s != null && !s.isBlank())
                .map(s -> s.trim().length() > 70 ? s.trim().substring(0, 70) : s.trim())
                .limit(3)
                .toList();

        contextService.appendTurn(conversationId, userMessage, parsed.message());
        return new ChatResponse(conversationId, parsed.message(), safeActions, safeSuggestions);
    }

    private String callGroq(Map<String, Object> payload) {
        try {
            String jsonBody = objectMapper.writeValueAsString(payload);
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(apiUrl))
                    .timeout(Duration.ofSeconds(timeoutSeconds))
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(jsonBody, StandardCharsets.UTF_8))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.error("Erreur API Groq (HTTP {}): {}", response.statusCode(), truncateForLog(response.body()));
                throw new BusinessException(
                        "ASSISTANT_PROVIDER_ERROR",
                        "L'assistant est momentanément indisponible. Merci de réessayer dans quelques instants.",
                        HttpStatus.BAD_GATEWAY
                );
            }

            JsonNode root = objectMapper.readTree(response.body());
            JsonNode contentNode = root.path("choices").path(0).path("message").path("content");
            if (contentNode.isMissingNode() || contentNode.asText("").isBlank()) {
                throw new BusinessException(
                        "ASSISTANT_EMPTY_REPLY",
                        "L'assistant n'a pas pu formuler de réponse. Veuillez reformuler votre question.",
                        HttpStatus.BAD_GATEWAY
                );
            }
            return contentNode.asText();
        } catch (BusinessException ex) {
            throw ex;
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            log.warn("Appel Groq interrompu.", ex);
            throw new BusinessException(
                    "ASSISTANT_TIMEOUT",
                    "La réponse de l'assistant a pris trop de temps. Veuillez réessayer.",
                    HttpStatus.GATEWAY_TIMEOUT
            );
        } catch (Exception ex) {
            log.error("Échec de communication avec Groq", ex);
            throw new BusinessException(
                    "ASSISTANT_UNAVAILABLE",
                    "Impossible de joindre l'assistant IA pour le moment. Vérifiez votre connexion ou réessayez plus tard.",
                    HttpStatus.SERVICE_UNAVAILABLE
            );
        }
    }

    private record ParsedAssistantReply(String message, List<ChatAction> actions, List<String> suggestions) {
    }

    private ParsedAssistantReply parseReply(String rawContent) {
        String trimmed = rawContent.trim();
        if (trimmed.startsWith("```")) {
            int firstNewline = trimmed.indexOf('\n');
            if (firstNewline > 0) {
                trimmed = trimmed.substring(firstNewline + 1);
            }
            if (trimmed.endsWith("```")) {
                trimmed = trimmed.substring(0, trimmed.length() - 3).trim();
            }
        }
        try {
            JsonNode node = objectMapper.readTree(trimmed);
            String message = node.path("message").asText("").trim();
            if (message.isEmpty()) {
                return new ParsedAssistantReply(rawContent.trim(), List.of(), List.of());
            }
            List<ChatAction> actions = new ArrayList<>();
            JsonNode actionsNode = node.path("actions");
            if (actionsNode.isArray()) {
                for (JsonNode a : actionsNode) {
                    actions.add(new ChatAction(
                            a.path("label").asText(""),
                            a.path("type").asText("NAVIGATE"),
                            a.path("route").asText("")
                    ));
                }
            }
            List<String> suggestions = new ArrayList<>();
            JsonNode suggestionsNode = node.path("suggestions");
            if (suggestionsNode.isArray()) {
                for (JsonNode s : suggestionsNode) {
                    if (s.isTextual()) suggestions.add(s.asText());
                }
            }
            return new ParsedAssistantReply(message, actions, suggestions);
        } catch (Exception ex) {
            log.debug("Réponse Groq non-JSON, repli en texte brut.");
            return new ParsedAssistantReply(rawContent.trim(), List.of(), List.of());
        }
    }

    private String truncateForLog(String value) {
        if (value == null) return "";
        return value.length() > 300 ? value.substring(0, 300) + "..." : value;
    }
}
