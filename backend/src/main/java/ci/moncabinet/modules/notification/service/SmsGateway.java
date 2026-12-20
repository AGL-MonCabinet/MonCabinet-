package ci.moncabinet.modules.notification.service;

import ci.moncabinet.modules.notification.domain.StatutSms;

public interface SmsGateway {

    record SmsSendResult(StatutSms statut, String passerelle, String erreurMessage) {}

    SmsSendResult sendSms(String toPhone, String message);
}
