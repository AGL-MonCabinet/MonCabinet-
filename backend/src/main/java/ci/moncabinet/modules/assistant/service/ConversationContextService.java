package ci.moncabinet.modules.assistant.service;

import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class ConversationContextService {

    private static final int MAX_MESSAGES_PER_CONVERSATION = 12;
    private static final int MAX_CONVERSATIONS = 500;
    private static final long TTL_SECONDS = 3600L;

    public record ChatMessage(String role, String content) {
    }

    private static final class ConversationState {
        final Deque<ChatMessage> messages = new ArrayDeque<>();
        volatile Instant lastActivity = Instant.now();
    }

    private final ConcurrentHashMap<String, ConversationState> conversations = new ConcurrentHashMap<>();

    public String normalizeConversationId(String rawId) {
        if (rawId != null && !rawId.isBlank()) {
            String trimmed = rawId.trim();
            if (trimmed.matches("^[a-zA-Z0-9\\-]{8,80}$")) {
                return trimmed;
            }
        }
        return UUID.randomUUID().toString();
    }

    public List<ChatMessage> getHistory(String conversationId) {
        pruneIfNeeded();
        ConversationState state = conversations.get(conversationId);
        if (state == null) return List.of();
        synchronized (state) {
            state.lastActivity = Instant.now();
            return new ArrayList<>(state.messages);
        }
    }

    public void appendTurn(String conversationId, String userMessage, String assistantMessage) {
        pruneIfNeeded();
        ConversationState state = conversations.computeIfAbsent(conversationId, k -> new ConversationState());
        synchronized (state) {
            state.messages.addLast(new ChatMessage("user", userMessage));
            state.messages.addLast(new ChatMessage("assistant", assistantMessage));
            while (state.messages.size() > MAX_MESSAGES_PER_CONVERSATION) {
                state.messages.pollFirst();
            }
            state.lastActivity = Instant.now();
        }
    }

    public void reset(String conversationId) {
        if (conversationId != null && !conversationId.isBlank()) {
            conversations.remove(conversationId.trim());
        }
    }

    private void pruneIfNeeded() {
        Instant cutoff = Instant.now().minusSeconds(TTL_SECONDS);
        conversations.entrySet().removeIf(entry -> entry.getValue().lastActivity.isBefore(cutoff));
        if (conversations.size() > MAX_CONVERSATIONS) {
            int toRemove = conversations.size() - MAX_CONVERSATIONS;
            var it = conversations.keySet().iterator();
            while (it.hasNext() && toRemove > 0) {
                it.next();
                it.remove();
                toRemove--;
            }
        }
    }
}
