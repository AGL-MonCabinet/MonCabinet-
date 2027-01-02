package ci.moncabinet.core.security;

import ci.moncabinet.core.common.ApiError;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.Deque;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedDeque;
import java.util.concurrent.atomic.AtomicLong;

@Component
public class RateLimitingFilter extends OncePerRequestFilter {

    private static final long WINDOW_MS = 60_000L;
    private static final int CLEANUP_INTERVAL = 64;
    private static final Set<String> LIMITED_POST_PATHS = Set.of(
            "/api/auth/login",
            "/api/auth/password/forgot",
            "/api/auth/password/reset",
            "/api/public/contact",
            "/api/public/onboarding/register"
    );

    private final ConcurrentHashMap<String, Deque<Long>> requestWindows = new ConcurrentHashMap<>();
    private final AtomicLong requestCounter = new AtomicLong();
    private final ObjectMapper objectMapper;
    private final boolean trustForwardedFor;
    private final int maxRequestsPerMinute;

    public RateLimitingFilter(
            ObjectMapper objectMapper,
            @Value("${app.security.trust-forwarded-for:false}") boolean trustForwardedFor,
            @Value("${app.security.rate-limit-max-requests:30}") int maxRequestsPerMinute
    ) {
        this.objectMapper = objectMapper;
        this.trustForwardedFor = trustForwardedFor;
        this.maxRequestsPerMinute = Math.max(1, maxRequestsPerMinute);
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String path = request.getRequestURI();
        boolean limited = "POST".equalsIgnoreCase(request.getMethod())
                && (LIMITED_POST_PATHS.contains(path)
                || path.contains("/sms-code")
                || path.startsWith("/api/public/newsletter"));
        if (limited) {
            if (requestCounter.incrementAndGet() % CLEANUP_INTERVAL == 0 || requestWindows.size() > 10_000) {
                evictStaleEntries();
            }
            String key = extractClientKey(request) + ":" + path;
            long now = Instant.now().toEpochMilli();
            Deque<Long> timestamps = requestWindows.computeIfAbsent(key, k -> new ConcurrentLinkedDeque<>());

            synchronized (timestamps) {
                while (!timestamps.isEmpty() && now - timestamps.peekFirst() > WINDOW_MS) {
                    timestamps.pollFirst();
                }
                if (timestamps.size() >= maxRequestsPerMinute) {
                    response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
                    response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                    response.setCharacterEncoding("UTF-8");
                    ApiError error = new ApiError(
                            HttpStatus.TOO_MANY_REQUESTS.value(),
                            "RATE_LIMIT_EXCEEDED",
                            "Trop de tentatives. Veuillez patienter une minute avant de réessayer.",
                            path
                    );
                    objectMapper.writeValue(response.getWriter(), error);
                    return;
                }
                timestamps.addLast(now);
            }
        }
        filterChain.doFilter(request, response);
    }

    private void evictStaleEntries() {
        long now = Instant.now().toEpochMilli();
        requestWindows.entrySet().removeIf(entry -> {
            Deque<Long> timestamps = entry.getValue();
            synchronized (timestamps) {
                while (!timestamps.isEmpty() && now - timestamps.peekFirst() > WINDOW_MS) {
                    timestamps.pollFirst();
                }
                return timestamps.isEmpty();
            }
        });
    }

    private String extractClientKey(HttpServletRequest request) {
        if (trustForwardedFor) {
            String forwarded = request.getHeader("X-Forwarded-For");
            if (forwarded != null && !forwarded.isBlank()) {
                String first = forwarded.split(",")[0].trim();
                if (!first.isBlank()) return first;
            }
        }
        return request.getRemoteAddr() != null ? request.getRemoteAddr() : "unknown";
    }
}
