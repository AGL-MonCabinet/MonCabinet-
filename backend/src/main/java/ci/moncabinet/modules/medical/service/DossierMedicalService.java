package ci.moncabinet.modules.medical.service;
import ci.moncabinet.modules.billing.service.FacturationService;
import ci.moncabinet.modules.medical.dto.MedicalDtos;
import ci.moncabinet.modules.patient.dto.PatientDtos;
import ci.moncabinet.modules.patient.service.PatientService;

import ci.moncabinet.core.common.BusinessException;
import ci.moncabinet.core.common.ConflictException;
import ci.moncabinet.core.common.ForbiddenException;
import ci.moncabinet.core.common.ResourceNotFoundException;
import ci.moncabinet.core.storage.DocumentStorage;
import ci.moncabinet.core.storage.DocumentUploadValidator;
import ci.moncabinet.core.storage.DownloadableFile;
import ci.moncabinet.modules.auth.domain.*;
import ci.moncabinet.modules.tenant.domain.*;
import ci.moncabinet.modules.patient.domain.*;
import ci.moncabinet.modules.agenda.domain.*;
import ci.moncabinet.modules.medical.domain.*;
import ci.moncabinet.modules.billing.domain.*;
import ci.moncabinet.modules.notification.domain.*;
import ci.moncabinet.modules.medical.domain.ActionAudit;
import ci.moncabinet.modules.billing.domain.StatutFacture;
import ci.moncabinet.modules.agenda.domain.StatutRendezVous;
import ci.moncabinet.modules.medical.dto.MedicalDtos.*;
import ci.moncabinet.modules.patient.dto.PatientDtos.AccesDossierDto;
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
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class DossierMedicalService {

    private static final ZoneId ABIDJAN_ZONE = ZoneId.of("Africa/Abidjan");

    private final DossierMedicalRepository dossierMedicalRepository;
    private final PatientRepository patientRepository;
    private final PraticienRepository praticienRepository;
    private final ConsultationRepository consultationRepository;
    private final OrdonnanceRepository ordonnanceRepository;
    private final DocumentMedicalRepository documentMedicalRepository;
    private final AccesDossierRepository accesDossierRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final RendezVousRepository rendezVousRepository;
    private final TarifActeRepository tarifActeRepository;
    private final FactureRepository factureRepository;
    private final PatientService patientService;
    private final FacturationService facturationService;
    private final PdfService pdfService;
    private final DocumentStorage documentStorage;
    private final DocumentUploadValidator uploadValidator;

    public DossierMedicalService(
            DossierMedicalRepository dossierMedicalRepository,
            PatientRepository patientRepository,
            PraticienRepository praticienRepository,
            ConsultationRepository consultationRepository,
            OrdonnanceRepository ordonnanceRepository,
            DocumentMedicalRepository documentMedicalRepository,
            AccesDossierRepository accesDossierRepository,
            UtilisateurRepository utilisateurRepository,
            RendezVousRepository rendezVousRepository,
            TarifActeRepository tarifActeRepository,
            FactureRepository factureRepository,
            PatientService patientService,
            FacturationService facturationService,
            PdfService pdfService,
            DocumentStorage documentStorage,
            DocumentUploadValidator uploadValidator
    ) {
        this.dossierMedicalRepository = dossierMedicalRepository;
        this.patientRepository = patientRepository;
        this.praticienRepository = praticienRepository;
        this.consultationRepository = consultationRepository;
        this.ordonnanceRepository = ordonnanceRepository;
        this.documentMedicalRepository = documentMedicalRepository;
        this.accesDossierRepository = accesDossierRepository;
        this.utilisateurRepository = utilisateurRepository;
        this.rendezVousRepository = rendezVousRepository;
        this.tarifActeRepository = tarifActeRepository;
        this.factureRepository = factureRepository;
        this.patientService = patientService;
        this.facturationService = facturationService;
        this.pdfService = pdfService;
        this.documentStorage = documentStorage;
        this.uploadValidator = uploadValidator;
    }

    @Transactional
    public DossierMedicalDetailDto getDossierByPatient(AuthenticatedUser user, Long patientId) {
        Praticien praticien = requirePraticien(user);
        DossierMedical dm = getOrCreateDossier(user.getCabinetId(), patientId);

        logAccess(user, dm, ActionAudit.CONSULTATION_DOSSIER, "Ouverture du dossier médical par " + praticien.getNomComplet());
        return buildDossierDetail(dm);
    }

    @Transactional
    public DossierMedicalDetailDto updateDossierInfo(AuthenticatedUser user, Long patientId, UpdateDossierMedicalRequest request) {
        requirePraticien(user);
        DossierMedical dm = getOrCreateDossier(user.getCabinetId(), patientId);
        dm.setGroupeSanguin(request.groupeSanguin());
        dm.setAntecedents(request.antecedents());
        dm.setAllergies(request.allergies());
        dm.setNotesGenerales(request.notesGenerales());
        dossierMedicalRepository.save(dm);

        logAccess(user, dm, ActionAudit.MODIFICATION_DOSSIER, "Mise à jour des antécédents, allergies ou notes générales");
        return buildDossierDetail(dm);
    }

    @Transactional
    public ConsultationDto addConsultation(AuthenticatedUser user, Long patientId, CreateConsultationRequest request) {
        Praticien praticien = requirePraticien(user);
        DossierMedical dm = getOrCreateDossier(user.getCabinetId(), patientId);

        Consultation c = new Consultation();
        c.setCabinet(dm.getCabinet());
        c.setDossierMedical(dm);
        c.setPraticien(praticien);
        c.setDateConsultation(Instant.now());
        c.setTypeConsultation(request.typeConsultation());
        c.setTensionArterielle(request.tensionArterielle());
        c.setPoulsBpm(request.poulsBpm());
        c.setTemperatureC(request.temperatureC());
        c.setPoidsKg(request.poidsKg());
        c.setMotif(request.motif().trim());
        c.setObservations(request.observations());
        c.setExamenClinique(request.examenClinique());
        c.setDiagnostic(request.diagnostic());
        c.setConduiteATenir(request.conduiteATenir());
        c.setNotesComplementaires(request.notesComplementaires());

        String actesSummary = request.actesRealises();
        List<TarifActe> selectedActes = List.of();
        if (request.tarifActeIds() != null && !request.tarifActeIds().isEmpty()) {
            selectedActes = request.tarifActeIds().stream()
                    .map(id -> tarifActeRepository.findByIdAndCabinetId(id, user.getCabinetId()).orElse(null))
                    .filter(a -> a != null)
                    .toList();
            if ((actesSummary == null || actesSummary.isBlank()) && !selectedActes.isEmpty()) {
                actesSummary = selectedActes.stream().map(TarifActe::getLibelle).collect(Collectors.joining(", "));
            }
        }
        c.setActesRealises(actesSummary);

        RendezVous linkedRdv = null;
        if (request.rendezVousId() != null) {
            linkedRdv = rendezVousRepository.findByIdAndCabinetId(request.rendezVousId(), user.getCabinetId())
                    .orElseThrow(() -> new ResourceNotFoundException("Rendez-vous introuvable."));
            c.setRendezVous(linkedRdv);
            if (request.marquerTermine()) {
                linkedRdv.setStatut(StatutRendezVous.TERMINE);
                linkedRdv.setTermineA(Instant.now());
                rendezVousRepository.save(linkedRdv);
            } else if (linkedRdv.getStatut() == StatutRendezVous.ARRIVE || linkedRdv.getStatut() == StatutRendezVous.PLANIFIE) {
                linkedRdv.setStatut(StatutRendezVous.EN_CONSULTATION);
                rendezVousRepository.save(linkedRdv);
            }
        }

        Consultation saved = consultationRepository.save(c);
        dm.getPatient().setDerniereVisite(LocalDate.now(ABIDJAN_ZONE));
        patientRepository.save(dm.getPatient());

        // Mettre à jour ou créer une facture si des actes facturables sont sélectionnés ou RDV terminé
        if (linkedRdv != null) {
            Facture f = facturationService.generateAutomaticInvoiceForArrival(linkedRdv);
            f.setConsultation(saved);
            if (!selectedActes.isEmpty() && f.getMontantPayeFcfa() == 0 && f.getStatut() == StatutFacture.EN_ATTENTE) {
                for (TarifActe acte : selectedActes) {
                    boolean alreadyIncluded = f.getLignes().stream().anyMatch(l -> l.getLibelle().equalsIgnoreCase(acte.getLibelle()));
                    if (!alreadyIncluded) {
                        LigneFacture lf = new LigneFacture();
                        lf.setFacture(f);
                        lf.setLibelle(acte.getLibelle());
                        lf.setQuantite(1);
                        lf.setPrixUnitaireFcfa(acte.getTarifFcfa());
                        lf.setMontantLigneFcfa(acte.getTarifFcfa());
                        f.getLignes().add(lf);
                        f.setMontantTotalFcfa(f.getMontantTotalFcfa() + acte.getTarifFcfa());
                    }
                }
            }
            factureRepository.save(f);
        }

        logAccess(user, dm, ActionAudit.AJOUT_CONSULTATION, "Enregistrement de consultation : " + saved.getMotif());
        return toConsultationDto(saved);
    }

    @Transactional(readOnly = true)
    public List<OrdonnanceDto> listOrdonnancesCabinet(AuthenticatedUser user) {
        requirePraticien(user);
        return ordonnanceRepository.findAllByCabinetIdWithDetails(user.getCabinetId()).stream()
                .map(this::toOrdonnanceDto)
                .toList();
    }

    @Transactional
    public OrdonnanceDto createOrdonnance(AuthenticatedUser user, SaveOrdonnanceRequest request) {
        Praticien praticien = requirePraticien(user);
        DossierMedical dm = getOrCreateDossier(user.getCabinetId(), request.patientId());

        Ordonnance ord = new Ordonnance();
        ord.setCabinet(dm.getCabinet());
        ord.setDossierMedical(dm);
        ord.setPraticien(praticien);
        ord.setDateOrdonnance(LocalDate.now(ABIDJAN_ZONE));
        ord.setNumeroOrdonnance(nextOrdonnanceNumber(user.getCabinetId()));
        ord.setSignee(false);
        ord.setInstructionsGenerales(request.instructionsGenerales());

        if (request.consultationId() != null) {
            Consultation cons = consultationRepository.findByIdAndCabinetId(request.consultationId(), user.getCabinetId())
                    .orElseThrow(() -> new ResourceNotFoundException("Consultation introuvable."));
            ord.setConsultation(cons);
        }

        int ordre = 1;
        for (LigneOrdonnanceRequest lr : request.lignes()) {
            LigneOrdonnance lo = new LigneOrdonnance();
            lo.setOrdonnance(ord);
            lo.setOrdre(ordre++);
            lo.setMedicament(lr.medicament().trim());
            lo.setPosologie(lr.posologie().trim());
            lo.setDuree(lr.duree().trim());
            lo.setInstructions(lr.instructions());
            ord.getLignes().add(lo);
        }

        Ordonnance saved = ordonnanceRepository.save(ord);
        logAccess(user, dm, ActionAudit.CREATION_ORDONNANCE, "Création ordonnance " + saved.getNumeroOrdonnance());
        return toOrdonnanceDto(saved);
    }

    @Transactional
    public OrdonnanceDto updateOrdonnance(AuthenticatedUser user, Long ordonnanceId, SaveOrdonnanceRequest request) {
        requirePraticien(user);
        Ordonnance ord = ordonnanceRepository.findByIdAndCabinetIdWithDetails(ordonnanceId, user.getCabinetId())
                .orElseThrow(() -> new ResourceNotFoundException("Ordonnance introuvable."));
        if (ord.isSignee()) {
            throw new ConflictException("PRESCRIPTION_SIGNED", "Une ordonnance déjà signée ne peut plus être modifiée.");
        }

        ord.setInstructionsGenerales(request.instructionsGenerales());
        ord.getLignes().clear();
        int ordre = 1;
        for (LigneOrdonnanceRequest lr : request.lignes()) {
            LigneOrdonnance lo = new LigneOrdonnance();
            lo.setOrdonnance(ord);
            lo.setOrdre(ordre++);
            lo.setMedicament(lr.medicament().trim());
            lo.setPosologie(lr.posologie().trim());
            lo.setDuree(lr.duree().trim());
            lo.setInstructions(lr.instructions());
            ord.getLignes().add(lo);
        }

        Ordonnance saved = ordonnanceRepository.save(ord);
        logAccess(user, ord.getDossierMedical(), ActionAudit.MODIFICATION_DOSSIER, "Modification ordonnance " + saved.getNumeroOrdonnance());
        return toOrdonnanceDto(saved);
    }

    @Transactional
    public OrdonnanceDto signOrdonnance(AuthenticatedUser user, Long ordonnanceId) {
        Praticien praticien = requirePraticien(user);
        Ordonnance ord = ordonnanceRepository.findByIdAndCabinetIdWithDetails(ordonnanceId, user.getCabinetId())
                .orElseThrow(() -> new ResourceNotFoundException("Ordonnance introuvable."));
        if (!ord.getPraticien().getId().equals(praticien.getId())) {
            throw new ForbiddenException("Seul le praticien prescripteur peut signer cette ordonnance.");
        }
        ord.setSignee(true);
        ord.setDateSignature(Instant.now());
        Ordonnance saved = ordonnanceRepository.save(ord);

        logAccess(user, ord.getDossierMedical(), ActionAudit.SIGNATURE_ORDONNANCE, "Signature ordonnance " + saved.getNumeroOrdonnance());
        return toOrdonnanceDto(saved);
    }

    @Transactional
    public byte[] exportOrdonnancePdf(AuthenticatedUser user, Long ordonnanceId) {
        requirePraticien(user);
        Ordonnance ord = ordonnanceRepository.findByIdAndCabinetIdWithDetails(ordonnanceId, user.getCabinetId())
                .orElseThrow(() -> new ResourceNotFoundException("Ordonnance introuvable."));
        logAccess(user, ord.getDossierMedical(), ActionAudit.EXPORT_PDF_ORDONNANCE, "Export PDF ordonnance " + ord.getNumeroOrdonnance());
        return pdfService.generateOrdonnancePdf(ord);
    }

    private Praticien requirePraticien(AuthenticatedUser user) {
        if (user.getPraticienId() == null) {
            throw new BusinessException("NOT_PRACTITIONER", "Aucun profil praticien actif n'est associé à ce compte.");
        }
        return praticienRepository.findByIdAndCabinetId(user.getPraticienId(), user.getCabinetId())
                .orElseThrow(() -> new ForbiddenException("Profil praticien introuvable dans ce cabinet."));
    }

    private DossierMedical getOrCreateDossier(Long cabinetId, Long patientId) {
        Patient patient = patientRepository.findByIdAndCabinetId(patientId, cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Patient introuvable dans ce cabinet."));
        return dossierMedicalRepository.findByCabinetIdAndPatientId(cabinetId, patientId)
                .orElseGet(() -> {
                    DossierMedical dm = new DossierMedical();
                    dm.setCabinet(patient.getCabinet());
                    dm.setPatient(patient);
                    return dossierMedicalRepository.save(dm);
                });
    }

    private void logAccess(AuthenticatedUser user, DossierMedical dm, ActionAudit action, String details) {
        Utilisateur u = utilisateurRepository.findByIdAndCabinetId(user.getId(), user.getCabinetId()).orElse(null);
        if (u == null) return;
        AccesDossier acces = new AccesDossier();
        acces.setCabinet(dm.getCabinet());
        acces.setDossierMedical(dm);
        acces.setPatient(dm.getPatient());
        acces.setUtilisateur(u);
        acces.setUtilisateurNom(user.getFullName());
        acces.setUtilisateurRoles(user.getRoles().stream().map(Enum::name).sorted().collect(Collectors.joining(", ")));
        acces.setAction(action);
        acces.setDetails(details);
        acces.setDateAcces(Instant.now());
        accesDossierRepository.save(acces);
    }

    private DossierMedicalDetailDto buildDossierDetail(DossierMedical dm) {
        Long cabinetId = dm.getCabinet().getId();
        List<ConsultationDto> consultations = consultationRepository
                .findByCabinetIdAndDossierMedicalIdOrderByDateConsultationDesc(cabinetId, dm.getId())
                .stream()
                .map(this::toConsultationDto)
                .toList();

        List<OrdonnanceDto> ordonnances = ordonnanceRepository
                .findByCabinetIdAndDossierMedicalIdWithDetails(cabinetId, dm.getId())
                .stream()
                .map(this::toOrdonnanceDto)
                .toList();

        List<DocumentMedicalDto> documents = documentMedicalRepository
                .findByCabinetIdAndPatientIdOrderByDateDocumentDescIdDesc(cabinetId, dm.getPatient().getId())
                .stream()
                .map(this::toDocumentDto)
                .toList();

        List<AccesDossierDto> audit = accesDossierRepository
                .findByCabinetIdAndPatientIdOrderByDateAccesDesc(cabinetId, dm.getPatient().getId())
                .stream()
                .map(a -> new AccesDossierDto(
                        a.getId(), a.getPatient().getId(), a.getUtilisateurNom(),
                        a.getUtilisateurRoles(), a.getAction(), a.getDetails(), a.getDateAcces()
                ))
                .toList();

        return new DossierMedicalDetailDto(
                dm.getId(),
                patientService.toPatientDto(dm.getPatient()),
                dm.getGroupeSanguin(),
                dm.getAntecedents(),
                dm.getAllergies(),
                dm.getNotesGenerales(),
                consultations,
                ordonnances,
                documents,
                audit
        );
    }

    @Transactional(readOnly = true)
    public List<ConsultationDto> listConsultationsCabinet(AuthenticatedUser user) {
        requirePraticien(user);
        return consultationRepository.findByCabinetIdOrderByDateConsultationDesc(user.getCabinetId()).stream()
                .map(this::toConsultationDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<DocumentMedicalDto> listDocumentsCabinet(AuthenticatedUser user, CategorieDocumentMedical categorie) {
        requirePraticien(user);
        List<DocumentMedical> list = categorie != null
                ? documentMedicalRepository.findByCabinetIdAndCategorieOrderByDateDocumentDescIdDesc(user.getCabinetId(), categorie)
                : documentMedicalRepository.findByCabinetIdOrderByDateDocumentDescIdDesc(user.getCabinetId());
        return list.stream().map(this::toDocumentDto).toList();
    }

    @Transactional
    public DocumentMedicalDto createDocument(AuthenticatedUser user, CreateDocumentMedicalRequest req) {
        Praticien praticien = requirePraticien(user);
        Patient patient = patientRepository.findByIdAndCabinetId(req.patientId(), user.getCabinetId())
                .orElseThrow(() -> new ResourceNotFoundException("Patient introuvable dans ce cabinet."));
        DocumentMedical doc = new DocumentMedical();
        doc.setCabinet(patient.getCabinet());
        doc.setPatient(patient);
        doc.setPraticien(praticien);
        doc.setTitre(req.titre().trim());
        doc.setCategorie(req.categorie());
        doc.setNomFichier(req.nomFichier().trim());
        doc.setTailleLabel(req.tailleLabel() != null && !req.tailleLabel().isBlank() ? req.tailleLabel().trim() : "PDF (1,0 Mo)");
        doc.setResume(req.resume());
        doc.setDateDocument(req.dateDocument() != null ? req.dateDocument() : LocalDate.now(ABIDJAN_ZONE));
        DocumentMedical saved = documentMedicalRepository.save(doc);

        DossierMedical dm = getOrCreateDossier(user.getCabinetId(), patient.getId());
        logAccess(user, dm, ActionAudit.MODIFICATION_DOSSIER, "Ajout document médical : " + saved.getTitre());
        return toDocumentDto(saved);
    }

    @Transactional
    public DocumentMedicalDto createDocumentWithFile(
            AuthenticatedUser user,
            UploadDocumentMedicalRequest req,
            MultipartFile file
    ) {
        Praticien praticien = requirePraticien(user);
        Patient patient = patientRepository.findByIdAndCabinetId(req.patientId(), user.getCabinetId())
                .orElseThrow(() -> new ResourceNotFoundException("Patient introuvable dans ce cabinet."));
        DocumentUploadValidator.ValidatedUpload upload = uploadValidator.validate(file);
        DocumentStorage.StoredDocument stored = documentStorage.store(
                "medical/" + user.getCabinetId() + "/" + patient.getId(), upload.bytes(), upload.extension()
        );

        DocumentMedical doc = new DocumentMedical();
        doc.setCabinet(patient.getCabinet());
        doc.setPatient(patient);
        doc.setPraticien(praticien);
        doc.setTitre(req.titre().trim());
        doc.setCategorie(req.categorie());
        doc.setNomFichier(upload.filename());
        doc.setTailleLabel(upload.sizeLabel());
        doc.setStorageKey(stored.storageKey());
        doc.setContentType(stored.contentType());
        doc.setTailleOctets(stored.sizeBytes());
        doc.setResume(req.resume());
        doc.setDateDocument(req.dateDocument() != null ? req.dateDocument() : LocalDate.now(ABIDJAN_ZONE));
        DocumentMedical saved = documentMedicalRepository.save(doc);

        DossierMedical dm = getOrCreateDossier(user.getCabinetId(), patient.getId());
        logAccess(user, dm, ActionAudit.MODIFICATION_DOSSIER,
                "Ajout document médical avec fichier : " + saved.getTitre() + " (" + upload.filename() + ")");
        return toDocumentDto(saved);
    }

    @Transactional(readOnly = true)
    public DownloadableFile downloadDocumentForPractitioner(AuthenticatedUser user, Long documentId) {
        requirePraticien(user);
        DocumentMedical doc = documentMedicalRepository.findByIdAndCabinetId(documentId, user.getCabinetId())
                .orElseThrow(() -> new ResourceNotFoundException("Document médical introuvable."));
        DossierMedical dm = getOrCreateDossier(user.getCabinetId(), doc.getPatient().getId());
        logAccess(user, dm, ActionAudit.CONSULTATION_DOSSIER,
                "Téléchargement document médical : " + doc.getTitre() + " (" + doc.getNomFichier() + ")");
        return loadDocument(doc);
    }

    @Transactional(readOnly = true)
    public DownloadableFile downloadDocumentForPatient(AuthenticatedUser user, Long documentId) {
        if (user.getPatientId() == null) {
            throw new ForbiddenException("Aucun dossier patient rattaché.");
        }
        DocumentMedical doc = documentMedicalRepository.findByIdAndCabinetId(documentId, user.getCabinetId())
                .orElseThrow(() -> new ResourceNotFoundException("Document médical introuvable."));
        if (!doc.getPatient().getId().equals(user.getPatientId())) {
            throw new ForbiddenException("Accès refusé à ce document médical.");
        }
        return loadDocument(doc);
    }

    private DownloadableFile loadDocument(DocumentMedical doc) {
        return new DownloadableFile(
                documentStorage.load(doc.getStorageKey()),
                doc.getNomFichier() != null ? doc.getNomFichier() : "document-" + doc.getId(),
                doc.getContentType() != null ? doc.getContentType() : "application/octet-stream"
        );
    }

    @Transactional(readOnly = true)
    public List<OrdonnanceDto> listOrdonnancesForPatient(AuthenticatedUser user) {
        if (user.getPatientId() == null) {
            throw new ForbiddenException("Aucun dossier patient rattaché.");
        }
        DossierMedical dm = dossierMedicalRepository.findByCabinetIdAndPatientId(user.getCabinetId(), user.getPatientId())
                .orElse(null);
        if (dm == null) return List.of();
        return ordonnanceRepository.findByCabinetIdAndDossierMedicalIdWithDetails(user.getCabinetId(), dm.getId()).stream()
                .map(this::toOrdonnanceDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public byte[] exportOrdonnancePdfForPatient(AuthenticatedUser user, Long ordonnanceId) {
        if (user.getPatientId() == null) {
            throw new ForbiddenException("Aucun dossier patient rattaché.");
        }
        Ordonnance ord = ordonnanceRepository.findByIdAndCabinetIdWithDetails(ordonnanceId, user.getCabinetId())
                .orElseThrow(() -> new ResourceNotFoundException("Ordonnance introuvable."));
        if (!ord.getDossierMedical().getPatient().getId().equals(user.getPatientId())) {
            throw new ForbiddenException("Accès refusé à cette ordonnance.");
        }
        return pdfService.generateOrdonnancePdf(ord);
    }

    @Transactional(readOnly = true)
    public List<DocumentMedicalDto> listDocumentsForPatient(AuthenticatedUser user) {
        if (user.getPatientId() == null) {
            throw new ForbiddenException("Aucun dossier patient rattaché.");
        }
        return documentMedicalRepository.findByCabinetIdAndPatientIdOrderByDateDocumentDescIdDesc(
                user.getCabinetId(), user.getPatientId()
        ).stream().map(this::toDocumentDto).toList();
    }

    @Transactional(readOnly = true)
    public DossierMedicalDetailDto getDossierForPatient(AuthenticatedUser user) {
        if (user.getPatientId() == null) {
            throw new ForbiddenException("Aucun dossier patient rattaché.");
        }
        DossierMedical dm = dossierMedicalRepository.findByCabinetIdAndPatientId(user.getCabinetId(), user.getPatientId())
                .orElse(null);
        if (dm == null) {
            Patient patient = patientRepository.findByIdAndCabinetId(user.getPatientId(), user.getCabinetId())
                    .orElseThrow(() -> new ResourceNotFoundException("Patient introuvable."));
            return new DossierMedicalDetailDto(
                    0L,
                    patientService.toPatientDto(patient),
                    null,
                    null,
                    null,
                    null,
                    List.of(),
                    List.of(),
                    List.of(),
                    List.of()
            );
        }
        return buildDossierDetail(dm);
    }

    private DocumentMedicalDto toDocumentDto(DocumentMedical doc) {
        return new DocumentMedicalDto(
                doc.getId(),
                doc.getPatient().getId(),
                doc.getPatient().getNomComplet(),
                doc.getPraticien() != null ? doc.getPraticien().getId() : null,
                doc.getPraticien() != null ? doc.getPraticien().getNomComplet() : "Cabinet",
                doc.getTitre(),
                doc.getCategorie(),
                doc.getNomFichier(),
                doc.getTailleLabel(),
                doc.getResume(),
                doc.getDateDocument(),
                doc.getStorageKey() != null
        );
    }

    private String nextOrdonnanceNumber(Long cabinetId) {
        long seq = ordonnanceRepository.countByCabinetId(cabinetId) + 1;
        return String.format("ORD-%d-%04d", LocalDate.now(ABIDJAN_ZONE).getYear(), seq);
    }

    private ConsultationDto toConsultationDto(Consultation c) {
        return new ConsultationDto(
                c.getId(),
                c.getDossierMedical().getId(),
                c.getDossierMedical().getPatient().getId(),
                c.getDossierMedical().getPatient().getNomComplet(),
                c.getPraticien().getId(),
                c.getPraticien().getNomComplet(),
                c.getPraticien().getSpecialite(),
                c.getRendezVous() != null ? c.getRendezVous().getId() : null,
                c.getDateConsultation(),
                c.getTypeConsultation(),
                c.getTensionArterielle(),
                c.getPoulsBpm(),
                c.getTemperatureC(),
                c.getPoidsKg(),
                c.getMotif(),
                c.getObservations(),
                c.getExamenClinique(),
                c.getDiagnostic(),
                c.getConduiteATenir(),
                c.getActesRealises(),
                c.getNotesComplementaires()
        );
    }

    public OrdonnanceDto toOrdonnanceDto(Ordonnance o) {
        Patient pat = o.getDossierMedical().getPatient();
        return new OrdonnanceDto(
                o.getId(),
                o.getNumeroOrdonnance(),
                o.getDossierMedical().getId(),
                pat.getId(),
                pat.getNomComplet(),
                pat.getDateNaissance(),
                pat.getTelephone(),
                o.getConsultation() != null ? o.getConsultation().getId() : null,
                o.getPraticien().getId(),
                o.getPraticien().getNomComplet(),
                o.getPraticien().getSpecialite(),
                o.getPraticien().getNumeroOrdre(),
                o.getCabinet().getNom(),
                o.getCabinet().getAdresse() + ", " + o.getCabinet().getCommune(),
                o.getCabinet().getTelephone(),
                o.getDateOrdonnance(),
                o.isSignee(),
                o.getDateSignature(),
                o.getInstructionsGenerales(),
                o.getLignes().stream()
                        .map(l -> new LigneOrdonnanceDto(
                                l.getId(), l.getOrdre(), l.getMedicament(), l.getPosologie(), l.getDuree(), l.getInstructions()
                        ))
                        .toList()
        );
    }
}
