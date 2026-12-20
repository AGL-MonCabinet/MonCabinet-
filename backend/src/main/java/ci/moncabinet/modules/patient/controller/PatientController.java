package ci.moncabinet.modules.patient.controller;
import ci.moncabinet.modules.patient.dto.PatientDtos;

import ci.moncabinet.modules.patient.dto.PatientDtos.*;
import ci.moncabinet.core.security.AuthenticatedUser;
import ci.moncabinet.modules.patient.service.PatientService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/patients")
public class PatientController {

    private final PatientService patientService;

    public PatientController(PatientService patientService) {
        this.patientService = patientService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('SECRETAIRE','PRATICIEN','RESPONSABLE','CAISSIERE')")
    public ResponseEntity<Page<PatientDto>> list(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String statut,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(patientService.listPatients(user.getCabinetId(), search, statut, page, size));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('SECRETAIRE','PRATICIEN','RESPONSABLE','PATIENT')")
    public ResponseEntity<PatientAdminDetailDto> getAdminDetail(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(patientService.getPatientAdminDetail(user, id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SECRETAIRE','RESPONSABLE')")
    public ResponseEntity<PatientDto> create(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody SavePatientRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(patientService.createPatient(user.getCabinetId(), request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SECRETAIRE','RESPONSABLE')")
    public ResponseEntity<PatientDto> update(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @Valid @RequestBody SavePatientRequest request
    ) {
        return ResponseEntity.ok(patientService.updatePatient(user.getCabinetId(), id, request));
    }
}
