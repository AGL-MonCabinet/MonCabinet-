package ci.moncabinet.modules.assistant.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public final class AssistantDtos {

    private AssistantDtos() {
    }

    public record ChatContext(
            @Size(max = 200, message = "La route courante est trop longue.")
            String currentPage,
            @Size(max = 40, message = "Le type d'utilisateur est invalide.")
            String userType
    ) {
    }

    public record ChatRequest(
            @Size(max = 80, message = "L'identifiant de conversation est trop long.")
            String conversationId,
            @NotBlank(message = "Veuillez saisir un message.")
            @Size(max = 1000, message = "Votre message ne doit pas dépasser 1000 caractères.")
            String message,
            @Valid
            ChatContext context
    ) {
    }

    public record ChatAction(
            String label,
            String type,
            String route
    ) {
    }

    public record ChatResponse(
            String conversationId,
            String message,
            List<ChatAction> actions,
            List<String> suggestions
    ) {
    }

    public record ResetConversationRequest(
            @Size(max = 80)
            String conversationId
    ) {
    }
}
