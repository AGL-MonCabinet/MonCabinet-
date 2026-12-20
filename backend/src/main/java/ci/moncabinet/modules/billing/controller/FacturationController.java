package ci.moncabinet.modules.billing.controller;
import ci.moncabinet.modules.billing.dto.BillingDtos;

import ci.moncabinet.modules.billing.domain.Paiement;
import ci.moncabinet.modules.billing.domain.StatutFacture;
import ci.moncabinet.modules.billing.dto.BillingDtos.*;
import ci.moncabinet.core.security.AuthenticatedUser;
import ci.moncabinet.modules.billing.service.FacturationService;
import ci.moncabinet.modules.medical.service.PdfService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/facturation")
public class FacturationController {

    private final FacturationService facturationService;
    private final PdfService pdfService;

    public FacturationController(FacturationService facturationService, PdfService pdfService) {
        this.facturationService = facturationService;
        this.pdfService = pdfService;
    }

    @GetMapping("/factures")
    @PreAuthorize("hasAnyRole('CAISSIERE','RESPONSABLE')")
    public ResponseEntity<List<FactureDto>> listFactures(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(required = false) StatutFacture statut,
            @RequestParam(required = false) String search
    ) {
        return ResponseEntity.ok(facturationService.listInvoices(user.getCabinetId(), statut, search));
    }

    @GetMapping("/factures/{id}")
    @PreAuthorize("hasAnyRole('CAISSIERE','RESPONSABLE')")
    public ResponseEntity<FactureDto> getFacture(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(facturationService.getInvoice(user.getCabinetId(), id));
    }

    @PostMapping("/factures")
    @PreAuthorize("hasAnyRole('CAISSIERE','RESPONSABLE')")
    public ResponseEntity<FactureDto> createFacture(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody CreateFactureRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(facturationService.createInvoice(user.getCabinetId(), request));
    }

    @PostMapping("/factures/{id}/paiements")
    @PreAuthorize("hasAnyRole('CAISSIERE','RESPONSABLE')")
    public ResponseEntity<FactureDto> recordPaiement(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @Valid @RequestBody RecordPaiementRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(facturationService.recordPayment(user, id, request));
    }

    @GetMapping("/paiements/{id}/recu-pdf")
    @PreAuthorize("hasAnyRole('CAISSIERE','RESPONSABLE')")
    public ResponseEntity<byte[]> downloadReceipt(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id
    ) {
        Paiement paiement = facturationService.getPaiementOwned(user.getCabinetId(), id);
        byte[] pdf = pdfService.generateReceiptPdf(paiement);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=recu-" + id + ".pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }

    @GetMapping("/paiements")
    @PreAuthorize("hasAnyRole('CAISSIERE','RESPONSABLE')")
    public ResponseEntity<List<PaiementDto>> listPayments(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(facturationService.listRecentPayments(user.getCabinetId()));
    }

    @GetMapping("/caisse/jour")
    @PreAuthorize("hasAnyRole('CAISSIERE','RESPONSABLE')")
    public ResponseEntity<CaisseJourSummaryDto> getCaisseJour(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return ResponseEntity.ok(facturationService.getDailyCashSummary(user.getCabinetId(), date));
    }

    @PostMapping("/caisse/cloturer")
    @PreAuthorize("hasAnyRole('CAISSIERE','RESPONSABLE')")
    public ResponseEntity<ClotureJourneeDto> cloturerJournee(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestBody(required = false) CloseCaisseRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(facturationService.closeDay(user, date, request));
    }

    @PostMapping("/caisse/clotures/{id}/reouvrir")
    @PreAuthorize("hasRole('RESPONSABLE')")
    public ResponseEntity<ClotureJourneeDto> reouvrirJournee(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @Valid @RequestBody ReouvrirJourneeRequest request
    ) {
        return ResponseEntity.ok(facturationService.reopenDay(user, id, request));
    }

    @GetMapping("/caisse/clotures")
    @PreAuthorize("hasAnyRole('CAISSIERE','RESPONSABLE')")
    public ResponseEntity<List<ClotureJourneeDto>> listClotures(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(facturationService.listClotures(user.getCabinetId()));
    }
}
