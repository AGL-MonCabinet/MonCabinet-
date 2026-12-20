package ci.moncabinet.modules.billing.service;
import ci.moncabinet.modules.billing.dto.BillingDtos;

import ci.moncabinet.core.common.BusinessException;
import ci.moncabinet.core.common.ConflictException;
import ci.moncabinet.core.common.ForbiddenException;
import ci.moncabinet.core.common.ResourceNotFoundException;
import ci.moncabinet.modules.auth.domain.*;
import ci.moncabinet.modules.tenant.domain.*;
import ci.moncabinet.modules.patient.domain.*;
import ci.moncabinet.modules.agenda.domain.*;
import ci.moncabinet.modules.medical.domain.*;
import ci.moncabinet.modules.billing.domain.*;
import ci.moncabinet.modules.notification.domain.*;
import ci.moncabinet.modules.billing.domain.ModePaiement;
import ci.moncabinet.modules.auth.domain.Role;
import ci.moncabinet.modules.billing.domain.StatutFacture;
import ci.moncabinet.modules.billing.dto.BillingDtos.*;
import ci.moncabinet.modules.auth.repository.*;
import ci.moncabinet.modules.tenant.repository.*;
import ci.moncabinet.modules.patient.repository.*;
import ci.moncabinet.modules.agenda.repository.*;
import ci.moncabinet.modules.medical.repository.*;
import ci.moncabinet.modules.billing.repository.*;
import ci.moncabinet.modules.notification.repository.*;
import ci.moncabinet.core.security.AuthenticatedUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

@Service
public class FacturationService {

    private static final ZoneId ABIDJAN_ZONE = ZoneId.of("Africa/Abidjan");

    private final FactureRepository factureRepository;
    private final PaiementRepository paiementRepository;
    private final ClotureJourneeRepository clotureJourneeRepository;
    private final PatientRepository patientRepository;
    private final CabinetRepository cabinetRepository;
    private final RendezVousRepository rendezVousRepository;

    public FacturationService(
            FactureRepository factureRepository,
            PaiementRepository paiementRepository,
            ClotureJourneeRepository clotureJourneeRepository,
            PatientRepository patientRepository,
            CabinetRepository cabinetRepository,
            RendezVousRepository rendezVousRepository
    ) {
        this.factureRepository = factureRepository;
        this.paiementRepository = paiementRepository;
        this.clotureJourneeRepository = clotureJourneeRepository;
        this.patientRepository = patientRepository;
        this.cabinetRepository = cabinetRepository;
        this.rendezVousRepository = rendezVousRepository;
    }

    @Transactional
    public Facture generateAutomaticInvoiceForArrival(RendezVous rdv) {
        Optional<Facture> existing = factureRepository.findByCabinetIdAndRendezVousId(rdv.getCabinet().getId(), rdv.getId());
        if (existing.isPresent()) {
            return existing.get();
        }

        long amount = rdv.getPraticien().getTarifConsultationFcfa();
        if (rdv.getMotif() != null && rdv.getMotif().getTarifFcfa() != null && rdv.getMotif().getTarifFcfa() > 0) {
            amount = rdv.getMotif().getTarifFcfa();
        }

        Facture facture = new Facture();
        facture.setCabinet(rdv.getCabinet());
        facture.setNumeroFacture(nextInvoiceNumber(rdv.getCabinet().getId()));
        facture.setPatient(rdv.getPatient());
        facture.setRendezVous(rdv);
        facture.setDateEmission(LocalDate.now(ABIDJAN_ZONE));
        facture.setDateEcheance(LocalDate.now(ABIDJAN_ZONE).plusDays(7));
        facture.setStatut(StatutFacture.EN_ATTENTE);
        facture.setNotes("Facture générée automatiquement à l'arrivée du patient (" + rdv.getPraticien().getNomComplet() + ")");

        LigneFacture ligne = new LigneFacture();
        ligne.setFacture(facture);
        ligne.setLibelle(rdv.getMotifLibelle() + " — " + rdv.getPraticien().getNomComplet());
        ligne.setQuantite(1);
        ligne.setPrixUnitaireFcfa(amount);
        ligne.setMontantLigneFcfa(amount);
        facture.getLignes().add(ligne);
        facture.setMontantTotalFcfa(amount);
        facture.setMontantPayeFcfa(0L);

        return factureRepository.save(facture);
    }

    @Transactional
    public void refreshOverdueInvoices(Long cabinetId) {
        LocalDate today = LocalDate.now(ABIDJAN_ZONE);
        List<Facture> overdue = factureRepository.findByCabinetIdAndStatutInAndDateEcheanceBefore(
                cabinetId, List.of(StatutFacture.EN_ATTENTE), today);
        for (Facture f : overdue) {
            if (f.getMontantPayeFcfa() < f.getMontantTotalFcfa()) {
                f.setStatut(StatutFacture.EN_RETARD);
                factureRepository.save(f);
            }
        }
    }

    @Transactional
    public List<FactureDto> listInvoices(Long cabinetId, StatutFacture statut, String search) {
        refreshOverdueInvoices(cabinetId);
        return factureRepository.searchByCabinet(cabinetId, statut, search).stream()
                .map(f -> toFactureDto(f, paiementRepository.findByCabinetIdAndFactureIdOrderByDatePaiementDesc(cabinetId, f.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public FactureDto getInvoice(Long cabinetId, Long factureId) {
        Facture f = factureRepository.findByIdAndCabinetIdWithDetails(factureId, cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Facture introuvable."));
        List<Paiement> paiements = paiementRepository.findByCabinetIdAndFactureIdOrderByDatePaiementDesc(cabinetId, factureId);
        return toFactureDto(f, paiements);
    }

    @Transactional
    public FactureDto createInvoice(Long cabinetId, CreateFactureRequest request) {
        Cabinet cabinet = cabinetRepository.findById(cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Cabinet introuvable."));
        Patient patient = patientRepository.findByIdAndCabinetId(request.patientId(), cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Patient introuvable dans ce cabinet."));

        Facture facture = new Facture();
        facture.setCabinet(cabinet);
        facture.setNumeroFacture(nextInvoiceNumber(cabinetId));
        facture.setPatient(patient);
        if (request.rendezVousId() != null) {
            RendezVous rdv = rendezVousRepository.findByIdAndCabinetId(request.rendezVousId(), cabinetId)
                    .orElseThrow(() -> new ResourceNotFoundException("Rendez-vous introuvable."));
            facture.setRendezVous(rdv);
        }
        LocalDate today = LocalDate.now(ABIDJAN_ZONE);
        facture.setDateEmission(today);
        facture.setDateEcheance(request.dateEcheance() != null ? request.dateEcheance() : today.plusDays(7));
        facture.setNotes(request.notes());

        long totalBrut = 0L;
        for (LigneFactureRequest lr : request.lignes()) {
            LigneFacture lf = new LigneFacture();
            lf.setFacture(facture);
            lf.setLibelle(lr.libelle().trim());
            lf.setQuantite(lr.quantite());
            lf.setPrixUnitaireFcfa(lr.prixUnitaireFcfa());
            long montant = lr.quantite() * lr.prixUnitaireFcfa();
            lf.setMontantLigneFcfa(montant);
            facture.getLignes().add(lf);
            totalBrut += montant;
        }
        int taux = request.tauxCouverturePct() != null ? Math.max(0, Math.min(100, request.tauxCouverturePct())) : 0;
        long couverture = Math.round(totalBrut * (taux / 100.0));
        long total = Math.max(0L, totalBrut - couverture);
        facture.setMontantBrutFcfa(totalBrut);
        facture.setCouvertureAssuranceLibelle(request.couvertureAssuranceLibelle());
        facture.setTauxCouverturePct(taux);
        facture.setMontantCouvertureFcfa(couverture);
        facture.setMontantTotalFcfa(total);
        facture.setMontantPayeFcfa(0L);
        facture.setStatut(total == 0 ? StatutFacture.PAYEE : StatutFacture.EN_ATTENTE);

        Facture saved = factureRepository.save(facture);
        return toFactureDto(saved, List.of());
    }

    @Transactional
    public FactureDto recordPayment(AuthenticatedUser user, Long factureId, RecordPaiementRequest request) {
        Long cabinetId = user.getCabinetId();
        LocalDate today = LocalDate.now(ABIDJAN_ZONE);

        // RG13 : impossible d'enregistrer un paiement sur une journée clôturée et verrouillée
        clotureJourneeRepository.findByCabinetIdAndDateCloture(cabinetId, today).ifPresent(cloture -> {
            if (cloture.isVerrouillee()) {
                throw new ConflictException(
                        "DAY_CLOSED",
                        "La caisse du jour (" + today + ") est déjà clôturée. Seule une réouverture par le responsable permet une modification."
                );
            }
        });

        Facture facture = factureRepository.findByIdAndCabinetIdWithDetails(factureId, cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Facture introuvable."));

        if (facture.getStatut() == StatutFacture.PAYEE) {
            throw new BusinessException("INVOICE_ALREADY_PAID", "Cette facture est déjà intégralement payée.");
        }

        long reste = Math.max(0L, facture.getMontantTotalFcfa() - facture.getMontantPayeFcfa());
        if (request.montantFcfa() > reste) {
            throw new BusinessException(
                    "PAYMENT_EXCEEDS_DUE",
                    "Le montant saisi (" + request.montantFcfa() + " FCFA) dépasse le reste à payer (" + reste + " FCFA)."
            );
        }

        Paiement paiement = new Paiement();
        paiement.setCabinet(facture.getCabinet());
        paiement.setFacture(facture);
        paiement.setMontantFcfa(request.montantFcfa());
        paiement.setModePaiement(request.modePaiement());
        paiement.setReferenceTransaction(request.referenceTransaction());
        paiement.setDatePaiement(Instant.now());
        paiement.setEnregistreParId(user.getId());
        paiement.setEnregistreParNom(user.getFullName());
        paiement.setNotes(request.notes());
        paiementRepository.save(paiement);

        long nouveauPaye = facture.getMontantPayeFcfa() + request.montantFcfa();
        facture.setMontantPayeFcfa(nouveauPaye);
        if (nouveauPaye >= facture.getMontantTotalFcfa()) {
            facture.setStatut(StatutFacture.PAYEE);
        } else if (facture.getDateEcheance().isBefore(today)) {
            facture.setStatut(StatutFacture.EN_RETARD);
        } else {
            facture.setStatut(StatutFacture.EN_ATTENTE);
        }
        factureRepository.save(facture);

        List<Paiement> paiements = paiementRepository.findByCabinetIdAndFactureIdOrderByDatePaiementDesc(cabinetId, factureId);
        return toFactureDto(facture, paiements);
    }

    @Transactional(readOnly = true)
    public CaisseJourSummaryDto getDailyCashSummary(Long cabinetId, LocalDate date) {
        LocalDate target = date != null ? date : LocalDate.now(ABIDJAN_ZONE);
        Instant start = target.atStartOfDay(ABIDJAN_ZONE).toInstant();
        Instant end = target.plusDays(1).atStartOfDay(ABIDJAN_ZONE).toInstant();

        List<Paiement> paiements = paiementRepository.findByCabinetIdAndDatePaiementRange(cabinetId, start, end);

        long especes = 0, orange = 0, mtn = 0, wave = 0, carte = 0;
        for (Paiement p : paiements) {
            switch (p.getModePaiement()) {
                case ESPECES -> especes += p.getMontantFcfa();
                case ORANGE_MONEY -> orange += p.getMontantFcfa();
                case MTN_MOMO -> mtn += p.getMontantFcfa();
                case WAVE -> wave += p.getMontantFcfa();
                case CARTE_BANCAIRE -> carte += p.getMontantFcfa();
            }
        }
        long total = especes + orange + mtn + wave + carte;

        List<Facture> impayees = factureRepository.searchByCabinet(cabinetId, null, null).stream()
                .filter(f -> f.getStatut() != StatutFacture.PAYEE)
                .toList();
        long impayeesMontant = impayees.stream()
                .mapToLong(f -> Math.max(0L, f.getMontantTotalFcfa() - f.getMontantPayeFcfa()))
                .sum();

        Optional<ClotureJournee> clotureOpt = clotureJourneeRepository.findByCabinetIdAndDateCloture(cabinetId, target);
        boolean verrouillee = clotureOpt.map(ClotureJournee::isVerrouillee).orElse(false);

        return new CaisseJourSummaryDto(
                target,
                total,
                especes,
                orange,
                mtn,
                wave,
                carte,
                paiements.size(),
                impayees.size(),
                impayeesMontant,
                verrouillee,
                clotureOpt.map(this::toClotureDto).orElse(null),
                paiements.stream().map(this::toPaiementDto).toList()
        );
    }

    @Transactional
    public ClotureJourneeDto closeDay(AuthenticatedUser user, LocalDate date) {
        return closeDay(user, date, null);
    }

    @Transactional
    public ClotureJourneeDto closeDay(AuthenticatedUser user, LocalDate date, CloseCaisseRequest request) {
        Long cabinetId = user.getCabinetId();
        LocalDate target = date != null ? date : LocalDate.now(ABIDJAN_ZONE);
        Cabinet cabinet = cabinetRepository.findById(cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Cabinet introuvable."));

        Optional<ClotureJournee> existingOpt = clotureJourneeRepository.findByCabinetIdAndDateCloture(cabinetId, target);
        if (existingOpt.isPresent() && existingOpt.get().isVerrouillee()) {
            throw new ConflictException("ALREADY_CLOSED", "Cette journée est déjà clôturée et verrouillée.");
        }

        CaisseJourSummaryDto summary = getDailyCashSummary(cabinetId, target);
        ClotureJournee cloture = existingOpt.orElseGet(ClotureJournee::new);
        cloture.setCabinet(cabinet);
        cloture.setDateCloture(target);
        cloture.setTotalEspecesFcfa(summary.totalEspecesFcfa());
        cloture.setTotalOrangeMoneyFcfa(summary.totalOrangeMoneyFcfa());
        cloture.setTotalMtnMomoFcfa(summary.totalMtnMomoFcfa());
        cloture.setTotalWaveFcfa(summary.totalWaveFcfa());
        cloture.setTotalCarteBancaireFcfa(summary.totalCarteBancaireFcfa());
        cloture.setTotalGeneralFcfa(summary.totalEncaisseFcfa());
        cloture.setNombrePaiements(summary.nombrePaiements());
        long comptees = request != null && request.especesCompteesFcfa() != null
                ? request.especesCompteesFcfa()
                : summary.totalEspecesFcfa();
        cloture.setEspecesCompteesFcfa(comptees);
        cloture.setEcartFcfa(comptees - summary.totalEspecesFcfa());
        cloture.setNotesCloture(request != null ? request.notesCloture() : null);
        cloture.setClotureParId(user.getId());
        cloture.setClotureParNom(user.getFullName());
        cloture.setVerrouillee(true);

        return toClotureDto(clotureJourneeRepository.save(cloture));
    }

    @Transactional(readOnly = true)
    public List<PaiementDto> listRecentPayments(Long cabinetId) {
        return paiementRepository.findTop50ByCabinetIdOrderByDatePaiementDesc(cabinetId).stream()
                .map(this::toPaiementDto)
                .toList();
    }

    @Transactional
    public ClotureJourneeDto reopenDay(AuthenticatedUser user, Long clotureId, ReouvrirJourneeRequest request) {
        if (!user.hasRole(Role.RESPONSABLE)) {
            throw new ForbiddenException("Seul le responsable du cabinet peut rouvrir une journée clôturée.");
        }
        ClotureJournee cloture = clotureJourneeRepository.findById(clotureId)
                .filter(c -> c.getCabinet().getId().equals(user.getCabinetId()))
                .orElseThrow(() -> new ResourceNotFoundException("Clôture introuvable."));

        cloture.setVerrouillee(false);
        cloture.setMotifReouverture(request.motif().trim());
        cloture.setReouverteParNom(user.getFullName());
        cloture.setDateReouverture(Instant.now());
        return toClotureDto(clotureJourneeRepository.save(cloture));
    }

    @Transactional(readOnly = true)
    public List<ClotureJourneeDto> listClotures(Long cabinetId) {
        return clotureJourneeRepository.findByCabinetIdOrderByDateClotureDesc(cabinetId).stream()
                .map(this::toClotureDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public Paiement getPaiementOwned(Long cabinetId, Long paiementId) {
        return paiementRepository.findByIdAndCabinetId(paiementId, cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Paiement introuvable."));
    }

    private String nextInvoiceNumber(Long cabinetId) {
        long seq = factureRepository.countByCabinetId(cabinetId) + 1;
        return String.format("FAC-%d-%04d", LocalDate.now(ABIDJAN_ZONE).getYear(), seq);
    }

    public FactureDto toFactureDto(Facture f, List<Paiement> paiements) {
        long brut = f.getMontantBrutFcfa() != null ? f.getMontantBrutFcfa() : f.getMontantTotalFcfa();
        return new FactureDto(
                f.getId(),
                f.getNumeroFacture(),
                f.getPatient().getId(),
                f.getPatient().getNomComplet(),
                f.getPatient().getTelephone(),
                f.getRendezVous() != null ? f.getRendezVous().getId() : null,
                f.getDateEmission(),
                f.getDateEcheance(),
                brut,
                f.getCouvertureAssuranceLibelle(),
                f.getTauxCouverturePct() != null ? f.getTauxCouverturePct() : 0,
                f.getMontantCouvertureFcfa() != null ? f.getMontantCouvertureFcfa() : 0L,
                f.getMontantTotalFcfa(),
                f.getMontantPayeFcfa(),
                Math.max(0L, f.getMontantTotalFcfa() - f.getMontantPayeFcfa()),
                f.getStatut(),
                f.getNotes(),
                f.getLignes().stream().map(l -> new LigneFactureDto(
                        l.getId(), l.getLibelle(), l.getQuantite(), l.getPrixUnitaireFcfa(), l.getMontantLigneFcfa()
                )).toList(),
                paiements.stream().map(this::toPaiementDto).toList()
        );
    }

    public PaiementDto toPaiementDto(Paiement p) {
        return new PaiementDto(
                p.getId(),
                p.getFacture().getId(),
                p.getFacture().getNumeroFacture(),
                p.getFacture().getPatient().getNomComplet(),
                p.getMontantFcfa(),
                p.getModePaiement(),
                p.getReferenceTransaction(),
                p.getDatePaiement(),
                p.getEnregistreParNom(),
                p.getNotes()
        );
    }

    private ClotureJourneeDto toClotureDto(ClotureJournee c) {
        return new ClotureJourneeDto(
                c.getId(),
                c.getDateCloture(),
                c.getTotalEspecesFcfa(),
                c.getTotalOrangeMoneyFcfa(),
                c.getTotalMtnMomoFcfa(),
                c.getTotalWaveFcfa(),
                c.getTotalCarteBancaireFcfa(),
                c.getTotalGeneralFcfa(),
                c.getNombrePaiements(),
                c.getEspecesCompteesFcfa(),
                c.getEcartFcfa() != null ? c.getEcartFcfa() : 0L,
                c.getNotesCloture(),
                c.getClotureParNom(),
                c.isVerrouillee(),
                c.getMotifReouverture(),
                c.getReouverteParNom(),
                c.getDateReouverture(),
                c.getCreatedAt()
        );
    }
}
