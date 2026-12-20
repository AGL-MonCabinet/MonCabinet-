package ci.moncabinet.modules.patient.service;
import ci.moncabinet.modules.agenda.service.RendezVousService;
import ci.moncabinet.modules.auth.service.AuthService;
import ci.moncabinet.modules.patient.dto.PatientDtos;

import ci.moncabinet.core.common.ConflictException;
import ci.moncabinet.core.common.ForbiddenException;
import ci.moncabinet.core.common.ResourceNotFoundException;
import ci.moncabinet.modules.tenant.domain.Cabinet;
import ci.moncabinet.modules.medical.domain.DossierMedical;
import ci.moncabinet.modules.patient.domain.Patient;
import ci.moncabinet.modules.auth.domain.Role;
import ci.moncabinet.modules.agenda.dto.AgendaDtos;
import ci.moncabinet.modules.patient.dto.PatientDtos.*;
import ci.moncabinet.modules.auth.repository.*;
import ci.moncabinet.modules.tenant.repository.*;
import ci.moncabinet.modules.patient.repository.*;
import ci.moncabinet.modules.agenda.repository.*;
import ci.moncabinet.modules.medical.repository.*;
import ci.moncabinet.modules.billing.repository.*;
import ci.moncabinet.modules.notification.repository.*;
import ci.moncabinet.core.security.AuthenticatedUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
public class PatientService {

    private final PatientRepository patientRepository;
    private final CabinetRepository cabinetRepository;
    private final DossierMedicalRepository dossierMedicalRepository;
    private final RendezVousRepository rendezVousRepository;
    private final AccesDossierRepository accesDossierRepository;
    private final RendezVousService rendezVousService;

    public PatientService(
            PatientRepository patientRepository,
            CabinetRepository cabinetRepository,
            DossierMedicalRepository dossierMedicalRepository,
            RendezVousRepository rendezVousRepository,
            AccesDossierRepository accesDossierRepository,
            RendezVousService rendezVousService
    ) {
        this.patientRepository = patientRepository;
        this.cabinetRepository = cabinetRepository;
        this.dossierMedicalRepository = dossierMedicalRepository;
        this.rendezVousRepository = rendezVousRepository;
        this.accesDossierRepository = accesDossierRepository;
        this.rendezVousService = rendezVousService;
    }

    @Transactional(readOnly = true)
    public Page<PatientDto> listPatients(Long cabinetId, String search, String statut, int page, int size) {
        return patientRepository.searchByCabinet(cabinetId, search, statut, PageRequest.of(page, size))
                .map(this::toPatientDto);
    }

    @Transactional(readOnly = true)
    public PatientAdminDetailDto getPatientAdminDetail(AuthenticatedUser user, Long patientId) {
        if (user.hasRole(Role.PATIENT) && !user.hasRole(Role.SECRETAIRE) && !user.hasRole(Role.PRATICIEN) && !user.hasRole(Role.RESPONSABLE)) {
            if (!patientId.equals(user.getPatientId())) {
                throw new ForbiddenException("Vous ne pouvez consulter que votre propre fiche.");
            }
        }
        Patient patient = patientRepository.findByIdAndCabinetId(patientId, user.getCabinetId())
                .orElseThrow(() -> new ResourceNotFoundException("Patient introuvable."));

        List<AgendaDtos.RendezVousDto> rdvs = rendezVousRepository
                .findByCabinetIdAndPatientIdOrderByDateRdvDescHeureDebutDesc(user.getCabinetId(), patientId)
                .stream()
                .map(rendezVousService::toRendezVousDto)
                .toList();

        List<AccesDossierDto> audit = accesDossierRepository
                .findByCabinetIdAndPatientIdOrderByDateAccesDesc(user.getCabinetId(), patientId)
                .stream()
                .map(a -> new AccesDossierDto(
                        a.getId(), a.getPatient().getId(), a.getUtilisateurNom(),
                        a.getUtilisateurRoles(), a.getAction(), a.getDetails(), a.getDateAcces()
                ))
                .toList();

        return new PatientAdminDetailDto(toPatientDto(patient), rdvs, audit);
    }

    @Transactional
    public PatientDto createPatient(Long cabinetId, SavePatientRequest request) {
        Cabinet cabinet = cabinetRepository.findById(cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Cabinet introuvable."));
        String phone = AuthService.normalizePhone(request.telephone());
        if (patientRepository.findByCabinetIdAndTelephone(cabinetId, phone).isPresent()) {
            throw new ConflictException("PATIENT_EXISTS", "Un patient avec ce numéro de téléphone existe déjà dans ce cabinet.");
        }

        Patient p = new Patient();
        p.setCabinet(cabinet);
        applyAdminFields(p, request, phone);
        Patient saved = patientRepository.save(p);

        if (dossierMedicalRepository.findByCabinetIdAndPatientId(cabinetId, saved.getId()).isEmpty()) {
            DossierMedical dm = new DossierMedical();
            dm.setCabinet(cabinet);
            dm.setPatient(saved);
            dossierMedicalRepository.save(dm);
        }
        return toPatientDto(saved);
    }

    @Transactional
    public PatientDto updatePatient(Long cabinetId, Long patientId, SavePatientRequest request) {
        Patient p = patientRepository.findByIdAndCabinetId(patientId, cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Patient introuvable."));
        String phone = AuthService.normalizePhone(request.telephone());
        patientRepository.findByCabinetIdAndTelephone(cabinetId, phone).ifPresent(other -> {
            if (!other.getId().equals(patientId)) {
                throw new ConflictException("PATIENT_PHONE_TAKEN", "Un autre patient utilise déjà ce numéro de téléphone.");
            }
        });
        applyAdminFields(p, request, phone);
        return toPatientDto(patientRepository.save(p));
    }

    @Transactional
    public PatientDto updateMySmsPreference(AuthenticatedUser user, boolean rappelSmsActif) {
        if (user.getPatientId() == null) {
            throw new ForbiddenException("Aucun profil patient rattaché à ce compte.");
        }
        Patient p = patientRepository.findByIdAndCabinetId(user.getPatientId(), user.getCabinetId())
                .orElseThrow(() -> new ResourceNotFoundException("Patient introuvable."));
        p.setRappelSmsActif(rappelSmsActif);
        return toPatientDto(patientRepository.save(p));
    }

    @Transactional
    public PatientDto updateMyProfile(AuthenticatedUser user, UpdateMyPatientProfileRequest req) {
        if (user.getPatientId() == null) {
            throw new ForbiddenException("Aucun profil patient rattaché à ce compte.");
        }
        Patient p = patientRepository.findByIdAndCabinetId(user.getPatientId(), user.getCabinetId())
                .orElseThrow(() -> new ResourceNotFoundException("Patient introuvable."));
        if (req.email() != null) {
            p.setEmail(req.email().trim().isEmpty() ? null : req.email().trim().toLowerCase());
        }
        if (req.dateNaissance() != null) {
            p.setDateNaissance(req.dateNaissance());
        }
        if (req.sexe() != null) {
            p.setSexe(req.sexe());
        }
        if (req.adresse() != null) {
            p.setAdresse(req.adresse().trim());
        }
        if (req.assuranceNom() != null) {
            p.setAssuranceNom(req.assuranceNom().trim().isEmpty() ? null : req.assuranceNom().trim());
        }
        if (req.assuranceNumero() != null) {
            p.setAssuranceNumero(req.assuranceNumero().trim().isEmpty() ? null : req.assuranceNumero().trim());
        }
        if (req.rappelSmsActif() != null) {
            p.setRappelSmsActif(req.rappelSmsActif());
        }
        return toPatientDto(patientRepository.save(p));
    }

    private void applyAdminFields(Patient p, SavePatientRequest r, String phone) {
        p.setNom(r.nom().trim());
        p.setPrenom(r.prenom().trim());
        p.setTelephone(phone);
        p.setEmail(r.email() != null ? r.email().trim() : null);
        p.setDateNaissance(r.dateNaissance());
        p.setSexe(r.sexe());
        p.setAdresse(r.adresse());
        p.setAssuranceNom(r.assuranceNom());
        p.setAssuranceNumero(r.assuranceNumero());
        if (r.rappelSmsActif() != null) {
            p.setRappelSmsActif(r.rappelSmsActif());
        }
        if (r.consentementDonnees() != null) {
            p.setConsentementDonnees(r.consentementDonnees());
            if (r.consentementDonnees() && p.getConsentementDate() == null) {
                p.setConsentementDate(Instant.now());
            }
        }
        if (r.statut() != null && !r.statut().isBlank()) {
            p.setStatut(r.statut().trim());
        }
    }

    public PatientDto toPatientDto(Patient p) {
        return new PatientDto(
                p.getId(),
                p.getNom(),
                p.getPrenom(),
                p.getNomComplet(),
                p.getTelephone(),
                p.getEmail(),
                p.getDateNaissance(),
                p.getSexe(),
                p.getAdresse(),
                p.getAssuranceNom(),
                p.getAssuranceNumero(),
                p.isRappelSmsActif(),
                p.isConsentementDonnees(),
                p.getStatut(),
                p.getDerniereVisite()
        );
    }
}
