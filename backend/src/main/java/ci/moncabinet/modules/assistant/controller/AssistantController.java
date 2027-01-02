package ci.moncabinet.modules.assistant.controller;

import ci.moncabinet.core.security.AuthenticatedUser;
import ci.moncabinet.modules.assistant.dto.AssistantDtos.ChatRequest;
import ci.moncabinet.modules.assistant.dto.AssistantDtos.ChatResponse;
import ci.moncabinet.modules.assistant.dto.AssistantDtos.ResetConversationRequest;
import ci.moncabinet.modules.assistant.service.ConversationContextService;
import ci.moncabinet.modules.assistant.service.GroqClientService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/chat")
public class AssistantController {

    private final GroqClientService groqClientService;
    private final ConversationContextService contextService;

    public AssistantController(
            GroqClientService groqClientService,
            ConversationContextService contextService
    ) {
        this.groqClientService = groqClientService;
        this.contextService = contextService;
    }

    @PostMapping("/ask")
    public ResponseEntity<ChatResponse> ask(@Valid @RequestBody ChatRequest request) {
        String currentPage = request.context() != null ? request.context().currentPage() : "/";
        String userType = resolveSafeUserType(request.context() != null ? request.context().userType() : null);

        ChatResponse response = groqClientService.ask(
                request.conversationId(),
                request.message(),
                currentPage,
                userType
        );
        return ResponseEntity.ok(response);
    }

    @PostMapping("/reset")
    public ResponseEntity<Map<String, String>> reset(@Valid @RequestBody ResetConversationRequest request) {
        if (request != null && request.conversationId() != null) {
            contextService.reset(request.conversationId());
        }
        return ResponseEntity.ok(Map.of("status", "ok"));
    }

    private String resolveSafeUserType(String requestedType) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof AuthenticatedUser current
                && current.getRoles() != null && !current.getRoles().isEmpty()) {
            return current.getRoles().iterator().next().name();
        }
        if (requestedType != null && !requestedType.isBlank()) {
            String normalized = requestedType.trim().toUpperCase();
            return switch (normalized) {
                case "PATIENT", "PRATICIEN", "RESPONSABLE", "SECRETAIRE", "CAISSIERE", "VISITOR" -> normalized;
                default -> "VISITOR";
            };
        }
        return "VISITOR";
    }
}
