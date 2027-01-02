package ci.moncabinet.modules.auth.service;
import ci.moncabinet.modules.auth.dto.AuthDtos;

import ci.moncabinet.core.common.BusinessException;
import ci.moncabinet.core.common.ForbiddenException;
import ci.moncabinet.core.common.ResourceNotFoundException;
import ci.moncabinet.modules.auth.domain.*;
import ci.moncabinet.modules.tenant.domain.*;
import ci.moncabinet.modules.patient.domain.*;
import ci.moncabinet.modules.agenda.domain.*;
import ci.moncabinet.modules.medical.domain.*;
import ci.moncabinet.modules.billing.domain.*;
import ci.moncabinet.modules.notification.domain.*;
import ci.moncabinet.modules.auth.domain.Role;
import ci.moncabinet.modules.notification.domain.TypeSms;
import ci.moncabinet.modules.auth.dto.AuthDtos.*;
import ci.moncabinet.modules.auth.repository.*;
import ci.moncabinet.modules.tenant.repository.*;
import ci.moncabinet.modules.patient.repository.*;
import ci.moncabinet.modules.agenda.repository.*;
import ci.moncabinet.modules.medical.repository.*;
import ci.moncabinet.modules.billing.repository.*;
import ci.moncabinet.modules.notification.repository.*;
import ci.moncabinet.core.security.AuthenticatedUser;
import ci.moncabinet.core.security.JwtService;
import ci.moncabinet.modules.notification.service.SmsService;
import ci.moncabinet.modules.tenant.service.OnboardingService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;
import java.util.Set;

@Service
public class AuthService {

    private final UtilisateurRepository utilisateurRepository;
    private final PraticienRepository praticienRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final CabinetRepository cabinetRepository;
    private final PatientRepository patientRepository;
    private final CodeVerificationSmsRepository codeVerificationSmsRepository;
    private final SmsService smsService;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final SecureRandom secureRandom = new SecureRandom();

    private final int maxLoginAttempts;
    private final int lockoutMinutes;
    private final boolean devOtpReveal;

    public AuthService(
            UtilisateurRepository utilisateurRepository,
            PraticienRepository praticienRepository,
            RefreshTokenRepository refreshTokenRepository,
            CabinetRepository cabinetRepository,
            PatientRepository patientRepository,
            CodeVerificationSmsRepository codeVerificationSmsRepository,
            SmsService smsService,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            @Value("${app.security.login-max-attempts:5}") int maxLoginAttempts,
            @Value("${app.security.login-lockout-minutes:15}") int lockoutMinutes,
            @Value("${app.sms.dev-otp-reveal:false}") boolean devOtpReveal
    ) {
        this.utilisateurRepository = utilisateurRepository;
        this.praticienRepository = praticienRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.cabinetRepository = cabinetRepository;
        this.patientRepository = patientRepository;
        this.codeVerificationSmsRepository = codeVerificationSmsRepository;
        this.smsService = smsService;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.maxLoginAttempts = maxLoginAttempts;
        this.lockoutMinutes = lockoutMinutes;
        this.devOtpReveal = devOtpReveal;
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        Utilisateur user = resolveUserForLogin(request);

        if (!user.isActif()) {
            throw new ForbiddenException("ACCOUNT_DISABLED", "Ce compte est désactivé. Contactez le responsable du cabinet.");
        }
        if (user.getLockedUntil() != null && user.getLockedUntil().isAfter(Instant.now())) {
            throw new BusinessException("ACCOUNT_LOCKED", "Compte temporairement verrouillé suite à plusieurs échecs. Réessayez plus tard.", HttpStatus.TOO_MANY_REQUESTS);
        }

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            int attempts = user.getFailedLoginAttempts() + 1;
            user.setFailedLoginAttempts(attempts);
            if (attempts >= maxLoginAttempts) {
                user.setLockedUntil(Instant.now().plus(lockoutMinutes, ChronoUnit.MINUTES));
            }
            utilisateurRepository.save(user);
            throw new BusinessException("INVALID_CREDENTIALS", "Adresse e-mail ou mot de passe incorrect.", HttpStatus.UNAUTHORIZED);
        }

        if (user.getRoles().equals(Set.of(Role.PATIENT))) {
            throw new ForbiddenException(
                    "PATIENT_LOGIN_VIA_SMS_REQUIRED",
                    "Les patients doivent se connecter avec leur code de vérification SMS."
            );
        }

        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        utilisateurRepository.save(user);

        return issueTokens(user);
    }

    private Utilisateur resolveUserForLogin(LoginRequest request) {
        if (request.cabinetSlug() != null && !request.cabinetSlug().isBlank()) {
            return utilisateurRepository.findByEmailAndCabinetSlug(request.email().trim(), request.cabinetSlug().trim())
                    .orElseThrow(() -> new BusinessException("INVALID_CREDENTIALS", "Adresse e-mail ou mot de passe incorrect.", HttpStatus.UNAUTHORIZED));
        }
        List<Utilisateur> matches = utilisateurRepository.findAllByEmailIgnoreCase(request.email().trim());
        if (matches.isEmpty()) {
            throw new BusinessException("INVALID_CREDENTIALS", "Adresse e-mail ou mot de passe incorrect.", HttpStatus.UNAUTHORIZED);
        }
        if (matches.size() > 1) {
            throw new BusinessException("AMBIGUOUS_CABINET", "Plusieurs cabinets correspondent à cet e-mail. Sélectionnez votre cabinet.", HttpStatus.BAD_REQUEST);
        }
        return matches.get(0);
    }

    @Transactional
    public AuthResponse refresh(RefreshRequest request) {
        String hash = jwtService.hashRefreshToken(request.refreshToken());
        RefreshToken stored = refreshTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new BusinessException("INVALID_REFRESH_TOKEN", "Session expirée. Veuillez vous reconnecter.", HttpStatus.UNAUTHORIZED));

        if (stored.isRevoked() || stored.getExpiresAt().isBefore(Instant.now())) {
            throw new BusinessException("INVALID_REFRESH_TOKEN", "Session expirée. Veuillez vous reconnecter.", HttpStatus.UNAUTHORIZED);
        }

        stored.setRevoked(true);
        refreshTokenRepository.save(stored);

        Utilisateur user = stored.getUtilisateur();
        if (!user.isActif()) {
            throw new ForbiddenException("ACCOUNT_DISABLED", "Compte désactivé.");
        }
        return issueTokens(user);
    }

    @Transactional
    public void logout(RefreshRequest request) {
        if (request == null || request.refreshToken() == null || request.refreshToken().isBlank()) {
            return;
        }
        String hash = jwtService.hashRefreshToken(request.refreshToken());
        refreshTokenRepository.findByTokenHash(hash).ifPresent(rt -> {
            rt.setRevoked(true);
            refreshTokenRepository.save(rt);
        });
    }

    @Transactional
    public SendSmsCodeResponse sendPatientVerificationCode(String cabinetSlug, SendSmsCodeRequest request) {
        Cabinet cabinet = cabinetRepository.findBySlugAndActifTrue(cabinetSlug)
                .orElseThrow(() -> new ResourceNotFoundException("Cabinet introuvable."));

        String phone = normalizePhone(request.telephone());
        String code = String.format("%06d", secureRandom.nextInt(1_000_000));

        CodeVerificationSms verification = new CodeVerificationSms();
        verification.setCabinet(cabinet);
        verification.setTelephone(phone);
        verification.setEmail(request.email());
        verification.setCode(code);
        verification.setExpiresAt(Instant.now().plus(10, ChronoUnit.MINUTES));
        codeVerificationSmsRepository.save(verification);

        String smsContent = String.format("%s - Votre code de vérification MonCabinet est : %s (valable 10 min).", cabinet.getNom(), code);
        SmsLog smsLog = smsService.sendAndLog(cabinet, null, phone, request.email(), TypeSms.CODE_VERIFICATION, smsContent);

        String message = switch (smsLog.getStatut()) {
            case ENVOYE -> "Un code de vérification a été envoyé par SMS au " + phone + ".";
            case NON_CONFIGURE -> "Aucune passerelle SMS externe n'est configurée sur ce serveur (statut : NON_CONFIGURE).";
            case ECHEC -> "Échec d'envoi SMS vers la passerelle configurée.";
            case EN_ATTENTE -> "Code généré et en attente d'envoi.";
        };

        return new SendSmsCodeResponse(
                message,
                smsLog.getStatut().name(),
                devOtpReveal ? code : null,
                600
        );
    }

    @Transactional
    public void verifyAndConsumeCode(Long cabinetId, String telephone, String code) {
        String phone = normalizePhone(telephone);
        CodeVerificationSms latest = codeVerificationSmsRepository
                .findTopByCabinetIdAndTelephoneOrderByCreatedAtDesc(cabinetId, phone)
                .orElseThrow(() -> new BusinessException("OTP_NOT_FOUND", "Aucun code de vérification trouvé pour ce numéro."));

        if (latest.isUtilise() || latest.getExpiresAt().isBefore(Instant.now())) {
            throw new BusinessException("OTP_EXPIRED", "Ce code de vérification a expiré. Veuillez en demander un nouveau.");
        }
        if (latest.getTentatives() >= 5) {
            throw new BusinessException("OTP_MAX_ATTEMPTS", "Nombre maximal de tentatives atteint pour ce code.");
        }
        if (!latest.getCode().equals(code.trim())) {
            latest.setTentatives(latest.getTentatives() + 1);
            codeVerificationSmsRepository.save(latest);
            throw new BusinessException("OTP_INVALID", "Code de vérification incorrect.");
        }

        latest.setVerifie(true);
        latest.setUtilise(true);
        codeVerificationSmsRepository.save(latest);
    }

    @Transactional
    public AuthResponse createPatientSession(String cabinetSlug, PatientSessionRequest request) {
        Cabinet cabinet = cabinetRepository.findBySlugAndActifTrue(cabinetSlug)
                .orElseThrow(() -> new ResourceNotFoundException("Cabinet introuvable."));

        String phone = normalizePhone(request.telephone());
        verifyAndConsumeCode(cabinet.getId(), phone, request.code());

        Patient patient = patientRepository.findByCabinetIdAndTelephone(cabinet.getId(), phone)
                .orElseThrow(() -> new ResourceNotFoundException("Aucun rendez-vous ou dossier administratif associé à ce numéro dans ce cabinet."));

        Utilisateur patientUser = utilisateurRepository.findByCabinetIdAndPatientId(cabinet.getId(), patient.getId())
                .orElseGet(() -> {
                    Utilisateur u = new Utilisateur();
                    u.setCabinet(cabinet);
                    u.setNom(patient.getNom());
                    u.setPrenom(patient.getPrenom());
                    u.setTelephone(phone);
                    String fallbackEmail = (patient.getEmail() != null && !patient.getEmail().isBlank())
                            ? patient.getEmail()
                            : phone.replaceAll("[^0-9]", "") + "@patient.moncabinet.local";
                    u.setEmail(fallbackEmail);
                    u.setPasswordHash(passwordEncoder.encode(jwtService.generateRawRefreshToken()));
                    u.setActif(true);
                    u.setPatientId(patient.getId());
                    u.setRoles(Set.of(Role.PATIENT));
                    Utilisateur saved = utilisateurRepository.save(u);
                    patient.setUtilisateurId(saved.getId());
                    patientRepository.save(patient);
                    return saved;
                });

        return issueTokens(patientUser);
    }

    @Transactional
    public AuthResponse registerPatient(String cabinetSlug, PatientRegistrationRequest request) {
        Cabinet cabinet = cabinetRepository.findBySlugAndActifTrue(cabinetSlug)
                .orElseThrow(() -> new ResourceNotFoundException("Cabinet introuvable."));

        String phone = normalizePhone(request.telephone());
        verifyAndConsumeCode(cabinet.getId(), phone, request.code());

        if (patientRepository.findByCabinetIdAndTelephone(cabinet.getId(), phone).isPresent()) {
            throw new BusinessException(
                    "PATIENT_EXISTS",
                    "Un dossier existe déjà pour ce numéro. Connectez-vous avec le code SMS."
            );
        }

        String email = request.email().trim().toLowerCase();
        if (utilisateurRepository.findByCabinetIdAndEmailIgnoreCase(cabinet.getId(), email).isPresent()) {
            throw new BusinessException(
                    "EMAIL_EXISTS",
                    "Cette adresse e-mail est déjà associée à un compte dans ce cabinet."
            );
        }

        Patient patient = new Patient();
        patient.setCabinet(cabinet);
        patient.setNom(request.nom().trim());
        patient.setPrenom(request.prenom().trim());
        patient.setTelephone(phone);
        patient.setEmail(email);
        patient.setConsentementDonnees(true);
        patient.setConsentementDate(Instant.now());
        patient = patientRepository.save(patient);

        Utilisateur user = new Utilisateur();
        user.setCabinet(cabinet);
        user.setNom(patient.getNom());
        user.setPrenom(patient.getPrenom());
        user.setEmail(email);
        user.setTelephone(phone);
        user.setPasswordHash(passwordEncoder.encode(jwtService.generateRawRefreshToken()));
        user.setActif(true);
        user.setPatientId(patient.getId());
        user.setRoles(Set.of(Role.PATIENT));
        user = utilisateurRepository.save(user);

        patient.setUtilisateurId(user.getId());
        patientRepository.save(patient);
        return issueTokens(user);
    }

    @Transactional(readOnly = true)
    public UserProfileDto getProfile(AuthenticatedUser currentUser) {
        Utilisateur user = currentUser.getCabinetId() != null
                ? utilisateurRepository.findByIdAndCabinetId(currentUser.getId(), currentUser.getCabinetId())
                        .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable."))
                : utilisateurRepository.findById(currentUser.getId())
                        .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable."));
        return toUserProfile(user, currentUser.getPraticienId());
    }

    @Transactional
    public void changePassword(AuthenticatedUser currentUser, ChangePasswordRequest request) {
        Utilisateur user = currentUser.getCabinetId() != null
                ? utilisateurRepository.findByIdAndCabinetId(currentUser.getId(), currentUser.getCabinetId())
                        .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable."))
                : utilisateurRepository.findById(currentUser.getId())
                        .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable."));
        if (OnboardingService.PENDING_PASSWORD_HASH.equals(user.getPasswordHash())
                || !passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BusinessException("INVALID_CURRENT_PASSWORD", "Le mot de passe actuel est incorrect.", HttpStatus.UNAUTHORIZED);
        }
        if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())) {
            throw new BusinessException("PASSWORD_UNCHANGED", "Le nouveau mot de passe doit être différent de l'actuel.");
        }
        applyNewPassword(user, request.newPassword());
    }

    @Transactional
    public SendSmsCodeResponse forgotPassword(ForgotPasswordRequest request) {
        Utilisateur user = resolveStaffUserByEmail(request.email(), request.cabinetSlug());
        if (user.getTelephone() == null || user.getTelephone().isBlank()) {
            throw new BusinessException("PHONE_MISSING", "Aucun numéro de téléphone vérifié n'est associé à ce compte.");
        }
        return sendPatientVerificationCode(
                user.getCabinet().getSlug(),
                new SendSmsCodeRequest(user.getTelephone(), user.getEmail())
        );
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        Utilisateur user = resolveStaffUserByEmail(request.email(), request.cabinetSlug());
        verifyAndConsumeCode(user.getCabinet().getId(), user.getTelephone(), request.code());
        applyNewPassword(user, request.newPassword());
    }

    private void applyNewPassword(Utilisateur user, String rawPassword) {
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        utilisateurRepository.save(user);
        refreshTokenRepository.deleteByUtilisateurId(user.getId());
    }

    private Utilisateur resolveStaffUserByEmail(String email, String cabinetSlug) {
        List<Utilisateur> matches = (cabinetSlug != null && !cabinetSlug.isBlank())
                ? utilisateurRepository.findByEmailAndCabinetSlug(email.trim(), cabinetSlug.trim())
                        .map(List::of).orElseGet(List::of)
                : utilisateurRepository.findAllByEmailIgnoreCase(email.trim());
        if (matches.isEmpty()) {
            throw new ResourceNotFoundException("Aucun compte correspondant à cette adresse e-mail.");
        }
        if (matches.size() > 1) {
            throw new BusinessException("AMBIGUOUS_CABINET", "Plusieurs cabinets correspondent à cet e-mail. Sélectionnez votre cabinet.");
        }
        Utilisateur user = matches.get(0);
        if (!user.isActif()) {
            throw new ForbiddenException("ACCOUNT_DISABLED", "Ce compte est désactivé.");
        }
        if (user.getRoles().equals(Set.of(Role.PATIENT))) {
            throw new ForbiddenException("PATIENT_PASSWORD_RESET_UNAVAILABLE",
                    "Les patients se connectent uniquement avec leur code SMS.");
        }
        return user;
    }

    private AuthResponse issueTokens(Utilisateur user) {
        Optional<Praticien> praticienOpt = praticienRepository.findByUtilisateurId(user.getId());
        Long praticienId = praticienOpt.map(Praticien::getId).orElse(null);

        Long cabinetId = user.getCabinet() != null ? user.getCabinet().getId() : null;
        String cabinetSlug = user.getCabinet() != null ? user.getCabinet().getSlug() : null;

        AuthenticatedUser principal = new AuthenticatedUser(
                user.getId(),
                cabinetId,
                cabinetSlug,
                user.getEmail(),
                user.getNomComplet(),
                user.getPasswordHash(),
                user.isActif(),
                user.getRoles(),
                praticienId,
                user.getPatientId()
        );

        String accessToken = jwtService.generateAccessToken(principal);
        String rawRefresh = jwtService.generateRawRefreshToken();

        RefreshToken rt = new RefreshToken();
        rt.setUtilisateur(user);
        rt.setTokenHash(jwtService.hashRefreshToken(rawRefresh));
        rt.setExpiresAt(Instant.now().plusMillis(jwtService.getRefreshExpirationMs()));
        rt.setRevoked(false);
        refreshTokenRepository.save(rt);

        return new AuthResponse(
                accessToken,
                rawRefresh,
                jwtService.getAccessExpirationMs(),
                toUserProfile(user, praticienId)
        );
    }

    private UserProfileDto toUserProfile(Utilisateur user, Long praticienId) {
        Long cabinetId = user.getCabinet() != null ? user.getCabinet().getId() : null;
        String cabinetSlug = user.getCabinet() != null ? user.getCabinet().getSlug() : null;
        String cabinetNom = user.getCabinet() != null ? user.getCabinet().getNom() : "MonCabinet Plateforme";
        return new UserProfileDto(
                user.getId(),
                cabinetId,
                cabinetSlug,
                cabinetNom,
                user.getNom(),
                user.getPrenom(),
                user.getNomComplet(),
                user.getEmail(),
                user.getTelephone(),
                user.getRoles(),
                praticienId,
                user.getPatientId()
        );
    }

    public static String normalizePhone(String raw) {
        if (raw == null) return "";
        String cleaned = raw.trim().replaceAll("\\s+", " ");
        if (!cleaned.startsWith("+") && cleaned.replaceAll("\\D", "").length() == 10) {
            return "+225 " + cleaned.replaceAll("\\D", "").replaceFirst("(\\d{2})(\\d{2})(\\d{2})(\\d{2})(\\d{2})", "$1 $2 $3 $4 $5");
        }
        return cleaned;
    }
}
