package ci.moncabinet.modules.notification.service;

import ci.moncabinet.modules.notification.domain.StatutSms;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.util.Map;

@Component
@ConditionalOnProperty(name = "app.sms.provider", havingValue = "http")
public class HttpSmsGateway implements SmsGateway {

    private final RestTemplate restTemplate = new RestTemplate();
    private final String apiUrl;
    private final String apiKey;
    private final String senderId;

    public HttpSmsGateway(
            @Value("${app.sms.api-url}") String apiUrl,
            @Value("${app.sms.api-key}") String apiKey,
            @Value("${app.sms.sender-id:MonCabinet}") String senderId
    ) {
        this.apiUrl = apiUrl;
        this.apiKey = apiKey;
        this.senderId = senderId;
    }

    @Override
    public SmsSendResult sendSms(String toPhone, String message) {
        if (apiUrl == null || apiUrl.isBlank() || apiKey == null || apiKey.isBlank()) {
            return new SmsSendResult(
                    StatutSms.NON_CONFIGURE,
                    "HTTP_SMS_INCOMPLET",
                    "Paramètres SMS_API_URL ou SMS_API_KEY manquants."
            );
        }
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(apiKey);
            Map<String, Object> payload = Map.of(
                    "to", toPhone,
                    "from", senderId,
                    "message", message
            );
            ResponseEntity<String> res = restTemplate.postForEntity(apiUrl, new HttpEntity<>(payload, headers), String.class);
            if (res.getStatusCode().is2xxSuccessful()) {
                return new SmsSendResult(StatutSms.ENVOYE, "HTTP_SMS_CI", null);
            }
            return new SmsSendResult(StatutSms.ECHEC, "HTTP_SMS_CI", "HTTP " + res.getStatusCode());
        } catch (Exception ex) {
            return new SmsSendResult(StatutSms.ECHEC, "HTTP_SMS_CI", "Erreur d'envoi vers la passerelle SMS");
        }
    }
}
