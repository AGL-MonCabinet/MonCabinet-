package ci.moncabinet.modules.notification.service;

import ci.moncabinet.modules.notification.domain.StatutSms;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "app.sms.provider", havingValue = "none", matchIfMissing = true)
public class UnconfiguredSmsGateway implements SmsGateway {

    @Override
    public SmsSendResult sendSms(String toPhone, String message) {
        return new SmsSendResult(
                StatutSms.NON_CONFIGURE,
                "AUCUNE_PASSERELLE",
                "Passerelle SMS non configurée : aucun fournisseur SMS actif pour cette instance."
        );
    }
}
