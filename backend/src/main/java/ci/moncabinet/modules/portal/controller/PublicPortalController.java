package ci.moncabinet.modules.portal.controller;
import ci.moncabinet.modules.auth.dto.AuthDtos;
import ci.moncabinet.modules.portal.dto.PublicDtos;

import ci.moncabinet.modules.auth.dto.AuthDtos.*;
import ci.moncabinet.modules.portal.dto.PublicDtos.*;
import ci.moncabinet.core.security.AuthenticatedUser;
import ci.moncabinet.modules.auth.service.AuthService;
import ci.moncabinet.modules.portal.service.PublicPortalService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/public")
public class PublicPortalController {

    private final PublicPortalService publicPortalService;
    private final AuthService authService;

    public PublicPortalController(PublicPortalService publicPortalService, AuthService authService) {
        this.publicPortalService = publicPortalService;
        this.authService = authService;
    }

    @GetMapping("/cabinets")
    public ResponseEntity<List<CabinetSummaryDto>> listCabinets() {
        return ResponseEntity.ok(publicPortalService.listActiveCabinets());
    }

    @GetMapping("/discovery")
    public ResponseEntity<PublicDiscoveryDto> getDiscoveryCatalog() {
        return ResponseEntity.ok(publicPortalService.getDiscoveryCatalog());
    }

    @GetMapping("/praticiens/{id}")
    public ResponseEntity<PublicDoctorDetailDto> getPublicDoctorDetail(@PathVariable Long id) {
        return ResponseEntity.ok(publicPortalService.getPublicDoctorDetail(id));
    }

    @GetMapping("/establishments/map")
    public ResponseEntity<List<PublicEstablishmentMapDto>> listPublishedEstablishmentsForMap() {
        return ResponseEntity.ok(publicPortalService.listPublishedAbidjanEstablishments());
    }

    @GetMapping("/cabinets/{slug}")
    public ResponseEntity<CabinetPortalDto> getCabinetPortal(@PathVariable String slug) {
        return ResponseEntity.ok(publicPortalService.getCabinetPortal(slug));
    }

    @GetMapping("/cabinets/{slug}/creneaux")
    public ResponseEntity<List<CreneauPublicDto>> getSlots(
            @PathVariable String slug,
            @RequestParam(required = false) Long praticienId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to
    ) {
        return ResponseEntity.ok(publicPortalService.getAvailableSlots(slug, praticienId, from, to));
    }

    @PostMapping("/cabinets/{slug}/sms-code")
    public ResponseEntity<SendSmsCodeResponse> sendSmsCode(
            @PathVariable String slug,
            @Valid @RequestBody SendSmsCodeRequest request
    ) {
        return ResponseEntity.ok(authService.sendPatientVerificationCode(slug, request));
    }

    @PreAuthorize("hasRole('PATIENT')")
    @PostMapping("/cabinets/{slug}/rendez-vous")
    public ResponseEntity<PublicBookingConfirmationDto> confirmBooking(
            @PathVariable String slug,
            @Valid @RequestBody PublicBookingRequest request,
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(publicPortalService.confirmPublicBooking(slug, request, currentUser));
    }

    @PostMapping("/cabinets/{slug}/patient-session")
    public ResponseEntity<AuthResponse> patientSession(
            @PathVariable String slug,
            @Valid @RequestBody PatientSessionRequest request
    ) {
        return ResponseEntity.ok(authService.createPatientSession(slug, request));
    }

    @PostMapping("/cabinets/{slug}/patient-registration")
    public ResponseEntity<AuthResponse> registerPatient(
            @PathVariable String slug,
            @Valid @RequestBody PatientRegistrationRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.registerPatient(slug, request));
    }

    @PostMapping("/contact")
    public ResponseEntity<ContactSubmissionResponse> submitContactRequest(
            @Valid @RequestBody ContactRequestDto request,
            jakarta.servlet.http.HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(publicPortalService.submitContactRequest(request, httpRequest));
    }

    @PostMapping("/newsletter")
    public ResponseEntity<NewsletterResponse> subscribeNewsletter(
            @Valid @RequestBody NewsletterSubscriptionDto request
    ) {
        return ResponseEntity.ok(publicPortalService.subscribeNewsletter(request));
    }

    @PostMapping("/newsletter/unsubscribe")
    public ResponseEntity<NewsletterResponse> unsubscribeNewsletter(
            @Valid @RequestBody NewsletterUnsubscribeDto request
    ) {
        return ResponseEntity.ok(publicPortalService.unsubscribeNewsletter(request));
    }
}
