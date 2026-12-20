package ci.moncabinet.modules.agenda.controller;
import ci.moncabinet.modules.agenda.dto.AgendaDtos;

import ci.moncabinet.modules.agenda.domain.StatutRendezVous;
import ci.moncabinet.modules.agenda.dto.AgendaDtos.*;
import ci.moncabinet.core.security.AuthenticatedUser;
import ci.moncabinet.modules.agenda.service.RendezVousService;
import ci.moncabinet.modules.agenda.service.RendezVousService.AdminSendSmsResult;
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
@RequestMapping("/api/agenda")
public class AgendaController {

    private final RendezVousService rendezVousService;

    public AgendaController(RendezVousService rendezVousService) {
        this.rendezVousService = rendezVousService;
    }

    @GetMapping("/disponibilites")
    @PreAuthorize("hasAnyRole('SECRETAIRE','PRATICIEN','RESPONSABLE')")
    public ResponseEntity<List<DisponibiliteDto>> listDisponibilites(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(required = false) Long praticienId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end
    ) {
        return ResponseEntity.ok(rendezVousService.listDisponibilites(user.getCabinetId(), praticienId, start, end));
    }

    @PostMapping("/disponibilites")
    @PreAuthorize("hasAnyRole('PRATICIEN','SECRETAIRE','RESPONSABLE')")
    public ResponseEntity<DisponibiliteDto> createDisponibilite(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody CreateDisponibiliteRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(rendezVousService.createDisponibilite(user, request));
    }

    @PostMapping("/creneaux/generer")
    @PreAuthorize("hasAnyRole('SECRETAIRE','RESPONSABLE')")
    public ResponseEntity<List<CreneauDto>> generateCreneaux(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody GenerateCreneauxRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(rendezVousService.generateCreneaux(user.getCabinetId(), request));
    }

    @GetMapping("/creneaux")
    @PreAuthorize("hasAnyRole('SECRETAIRE','PRATICIEN','RESPONSABLE','PATIENT')")
    public ResponseEntity<List<CreneauDto>> listCreneaux(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(required = false) Long praticienId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end
    ) {
        return ResponseEntity.ok(rendezVousService.listCreneaux(user.getCabinetId(), praticienId, start, end));
    }

    @PatchMapping("/creneaux/{id}")
    @PreAuthorize("hasAnyRole('SECRETAIRE','RESPONSABLE')")
    public ResponseEntity<CreneauDto> updateCreneauQuota(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @Valid @RequestBody UpdateQuotaRequest request
    ) {
        return ResponseEntity.ok(rendezVousService.updateCreneauQuota(user.getCabinetId(), id, request));
    }

    @GetMapping("/rendez-vous")
    @PreAuthorize("hasAnyRole('SECRETAIRE','PRATICIEN','RESPONSABLE')")
    public ResponseEntity<List<RendezVousDto>> listRendezVous(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end,
            @RequestParam(required = false) Long praticienId,
            @RequestParam(required = false) StatutRendezVous statut
    ) {
        return ResponseEntity.ok(rendezVousService.listRendezVous(user, start, end, praticienId, statut));
    }

    @PostMapping("/rendez-vous")
    @PreAuthorize("hasAnyRole('SECRETAIRE','RESPONSABLE')")
    public ResponseEntity<RendezVousDto> createRendezVous(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody CreateRendezVousRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(rendezVousService.createBySecretariat(user.getCabinetId(), request));
    }

    @PatchMapping("/rendez-vous/{id}")
    @PreAuthorize("hasAnyRole('SECRETAIRE','PRATICIEN','RESPONSABLE','PATIENT')")
    public ResponseEntity<RendezVousDto> updateRendezVous(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @Valid @RequestBody UpdateRendezVousRequest request
    ) {
        return ResponseEntity.ok(rendezVousService.updateRendezVous(user, id, request));
    }

    @PostMapping("/rendez-vous/{id}/arrivee")
    @PreAuthorize("hasAnyRole('SECRETAIRE','RESPONSABLE')")
    public ResponseEntity<RendezVousDto> markArrived(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(rendezVousService.markArrived(user.getCabinetId(), id));
    }

    @PostMapping("/rendez-vous/{id}/annuler")
    @PreAuthorize("hasAnyRole('SECRETAIRE','RESPONSABLE','PATIENT')")
    public ResponseEntity<RendezVousDto> cancelRendezVous(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(rendezVousService.cancelRendezVous(user, id));
    }

    @PostMapping("/rendez-vous/{id}/rappel-sms")
    @PreAuthorize("hasAnyRole('SECRETAIRE','RESPONSABLE')")
    public ResponseEntity<AdminSendSmsResult> sendReminder(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(rendezVousService.triggerReminder(user.getCabinetId(), id));
    }
}
