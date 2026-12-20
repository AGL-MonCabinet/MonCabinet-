package ci.moncabinet.modules.analytics.service;
import ci.moncabinet.modules.agenda.service.RendezVousService;
import ci.moncabinet.modules.tenant.dto.AdminDashboardDtos;

import ci.moncabinet.core.common.ResourceNotFoundException;
import ci.moncabinet.modules.auth.domain.*;
import ci.moncabinet.modules.tenant.domain.*;
import ci.moncabinet.modules.patient.domain.*;
import ci.moncabinet.modules.agenda.domain.*;
import ci.moncabinet.modules.medical.domain.*;
import ci.moncabinet.modules.billing.domain.*;
import ci.moncabinet.modules.notification.domain.*;
import ci.moncabinet.modules.billing.domain.ModePaiement;
import ci.moncabinet.modules.tenant.domain.StatutAbonnement;
import ci.moncabinet.modules.billing.domain.StatutFacture;
import ci.moncabinet.modules.agenda.domain.StatutRendezVous;
import ci.moncabinet.modules.tenant.dto.AdminDashboardDtos.*;
import ci.moncabinet.modules.agenda.dto.AgendaDtos;
import ci.moncabinet.modules.auth.repository.*;
import ci.moncabinet.modules.tenant.repository.*;
import ci.moncabinet.modules.patient.repository.*;
import ci.moncabinet.modules.agenda.repository.*;
import ci.moncabinet.modules.medical.repository.*;
import ci.moncabinet.modules.billing.repository.*;
import ci.moncabinet.modules.notification.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.NumberFormat;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class DashboardService {

    private static final ZoneId ABIDJAN_ZONE = ZoneId.of("Africa/Abidjan");
    private static final DateTimeFormatter SHORT_DATE = DateTimeFormatter.ofPattern("dd/MM");

    private final CabinetRepository cabinetRepository;
    private final AbonnementRepository abonnementRepository;
    private final RendezVousRepository rendezVousRepository;
    private final FactureRepository factureRepository;
    private final PaiementRepository paiementRepository;
    private final ClotureJourneeRepository clotureJourneeRepository;
    private final RendezVousService rendezVousService;

    public DashboardService(
            CabinetRepository cabinetRepository,
            AbonnementRepository abonnementRepository,
            RendezVousRepository rendezVousRepository,
            FactureRepository factureRepository,
            PaiementRepository paiementRepository,
            ClotureJourneeRepository clotureJourneeRepository,
            RendezVousService rendezVousService
    ) {
        this.cabinetRepository = cabinetRepository;
        this.abonnementRepository = abonnementRepository;
        this.rendezVousRepository = rendezVousRepository;
        this.factureRepository = factureRepository;
        this.paiementRepository = paiementRepository;
        this.clotureJourneeRepository = clotureJourneeRepository;
        this.rendezVousService = rendezVousService;
    }

    @Transactional(readOnly = true)
    public DashboardOverviewDto getOverview(Long cabinetId, String periodParam) {
        String period = normalizePeriod(periodParam);
        LocalDate today = LocalDate.now(ABIDJAN_ZONE);
        LocalDate start = switch (period) {
            case "TODAY" -> today;
            case "7D" -> today.minusDays(6);
            case "30D" -> today.minusDays(29);
            case "3M" -> today.minusMonths(3).plusDays(1);
            case "1Y" -> today.minusYears(1).plusDays(1);
            default -> today.minusDays(6);
        };
        long daysSpan = ChronoUnit.DAYS.between(start, today) + 1;
        LocalDate prevStart = start.minusDays(daysSpan);
        LocalDate prevEnd = start.minusDays(1);

        Cabinet cabinet = cabinetRepository.findById(cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Cabinet introuvable."));
        Abonnement abo = abonnementRepository.findByCabinetId(cabinetId).orElse(null);

        long joursRestants = abo != null && abo.getDateEcheance() != null
                ? Math.max(0L, ChronoUnit.DAYS.between(today, abo.getDateEcheance()))
                : 0L;
        StatutAbonnement aboStatut = abo != null ? abo.getStatut() : StatutAbonnement.ESSAI;

        // Aujourd'hui
        List<RendezVous> todayRdvs = rendezVousRepository.findByCabinetAndPeriod(cabinetId, today, today, null, null);
        List<RendezVous> yesterdayRdvs = rendezVousRepository.findByCabinetAndPeriod(cabinetId, today.minusDays(1), today.minusDays(1), null, null);

        long rdvTodayActive = todayRdvs.stream().filter(r -> r.getStatut() != StatutRendezVous.ANNULE).count();
        long rdvYesterdayActive = yesterdayRdvs.stream().filter(r -> r.getStatut() != StatutRendezVous.ANNULE).count();

        long patientsRecus = todayRdvs.stream()
                .filter(r -> r.getStatut() == StatutRendezVous.ARRIVE
                        || r.getStatut() == StatutRendezVous.EN_CONSULTATION
                        || r.getStatut() == StatutRendezVous.TERMINE)
                .count();
        long patientsEnAttente = todayRdvs.stream()
                .filter(r -> r.getStatut() == StatutRendezVous.PLANIFIE
                        || r.getStatut() == StatutRendezVous.ARRIVE
                        || r.getStatut() == StatutRendezVous.EN_RETARD)
                .count();

        // CA du jour et comparaison veille
        Instant todayStart = today.atStartOfDay(ABIDJAN_ZONE).toInstant();
        Instant todayEnd = today.plusDays(1).atStartOfDay(ABIDJAN_ZONE).toInstant();
        Instant yestStart = today.minusDays(1).atStartOfDay(ABIDJAN_ZONE).toInstant();
        List<Paiement> todayPayments = paiementRepository.findByCabinetIdAndDatePaiementRange(cabinetId, todayStart, todayEnd);
        List<Paiement> yestPayments = paiementRepository.findByCabinetIdAndDatePaiementRange(cabinetId, yestStart, todayStart);

        long caJour = todayPayments.stream().mapToLong(Paiement::getMontantFcfa).sum();
        long caHier = yestPayments.stream().mapToLong(Paiement::getMontantFcfa).sum();

        // Factures impayées
        List<Facture> impayees = factureRepository.searchByCabinet(cabinetId, null, null).stream()
                .filter(f -> f.getStatut() != StatutFacture.PAYEE)
                .toList();
        long impayeesMontant = impayees.stream()
                .mapToLong(f -> Math.max(0L, f.getMontantTotalFcfa() - f.getMontantPayeFcfa()))
                .sum();

        // Période sélectionnée pour graphiques et taux d'absence
        List<RendezVous> periodRdvs = rendezVousRepository.findByCabinetAndPeriod(cabinetId, start, today, null, null);
        List<RendezVous> prevRdvs = rendezVousRepository.findByCabinetAndPeriod(cabinetId, prevStart, prevEnd, null, null);

        long totalPeriod = periodRdvs.size();
        long absentOrCancelled = periodRdvs.stream()
                .filter(r -> r.getStatut() == StatutRendezVous.ANNULE || r.getStatut() == StatutRendezVous.EN_RETARD)
                .count();
        long tauxAbs = totalPeriod > 0 ? Math.round((absentOrCancelled * 100.0) / totalPeriod) : 0L;

        long prevTotal = prevRdvs.size();
        long prevAbs = prevRdvs.stream()
                .filter(r -> r.getStatut() == StatutRendezVous.ANNULE || r.getStatut() == StatutRendezVous.EN_RETARD)
                .count();
        long prevTauxAbs = prevTotal > 0 ? Math.round((prevAbs * 100.0) / prevTotal) : 0L;

        // Évolution CA & Consultations par jour
        Instant pStart = start.atStartOfDay(ABIDJAN_ZONE).toInstant();
        List<Paiement> periodPayments = paiementRepository.findByCabinetIdAndDatePaiementRange(cabinetId, pStart, todayEnd);

        Map<LocalDate, Long> caByDay = new TreeMap<>();
        Map<LocalDate, Long> consultByDay = new TreeMap<>();
        Map<LocalDate, Long> absByDay = new TreeMap<>();
        for (LocalDate d = start; !d.isAfter(today); d = d.plusDays(1)) {
            caByDay.put(d, 0L);
            consultByDay.put(d, 0L);
            absByDay.put(d, 0L);
        }
        for (Paiement p : periodPayments) {
            LocalDate d = p.getDatePaiement().atZone(ABIDJAN_ZONE).toLocalDate();
            caByDay.computeIfPresent(d, (k, v) -> v + p.getMontantFcfa());
        }
        for (RendezVous r : periodRdvs) {
            if (r.getStatut() != StatutRendezVous.ANNULE) {
                consultByDay.computeIfPresent(r.getDateRdv(), (k, v) -> v + 1);
            }
            if (r.getStatut() == StatutRendezVous.ANNULE || r.getStatut() == StatutRendezVous.EN_RETARD) {
                absByDay.computeIfPresent(r.getDateRdv(), (k, v) -> v + 1);
            }
        }

        List<ChartPointDto> evolutionCa = caByDay.entrySet().stream()
                .map(e -> new ChartPointDto(e.getKey().format(SHORT_DATE), e.getValue(), 0L))
                .toList();
        List<ChartPointDto> consultationsParJour = consultByDay.entrySet().stream()
                .map(e -> new ChartPointDto(e.getKey().format(SHORT_DATE), e.getValue(), absByDay.getOrDefault(e.getKey(), 0L)))
                .toList();

        // Répartition par praticien
        Map<Long, PraticienShareDto> byPraticien = new LinkedHashMap<>();
        for (RendezVous r : periodRdvs) {
            if (r.getStatut() == StatutRendezVous.ANNULE) continue;
            Praticien p = r.getPraticien();
            byPraticien.compute(p.getId(), (k, existing) -> existing == null
                    ? new PraticienShareDto(p.getNomComplet(), p.getSpecialite(), p.getCouleurAgenda(), 1L)
                    : new PraticienShareDto(existing.praticienNom(), existing.specialite(), existing.couleur(), existing.consultations() + 1));
        }

        // Répartition des modes de paiement
        Map<ModePaiement, long[]> byMode = new EnumMap<>(ModePaiement.class);
        for (ModePaiement m : ModePaiement.values()) {
            byMode.put(m, new long[]{0L, 0L});
        }
        for (Paiement p : periodPayments) {
            long[] arr = byMode.get(p.getModePaiement());
            arr[0] += p.getMontantFcfa();
            arr[1] += 1;
        }
        List<PaymentMethodShareDto> repartitionPaiements = byMode.entrySet().stream()
                .map(e -> new PaymentMethodShareDto(e.getKey().name(), labelForMode(e.getKey()), e.getValue()[0], e.getValue()[1]))
                .toList();

        long presentsCount = periodRdvs.stream()
                .filter(r -> r.getStatut() == StatutRendezVous.ARRIVE
                        || r.getStatut() == StatutRendezVous.EN_CONSULTATION
                        || r.getStatut() == StatutRendezVous.TERMINE)
                .count();
        long planifiesCount = periodRdvs.stream().filter(r -> r.getStatut() == StatutRendezVous.PLANIFIE).count();
        List<ChartPointDto> presenceVsAbsence = List.of(
                new ChartPointDto("Présents", presentsCount, 0),
                new ChartPointDto("Planifiés", planifiesCount, 0),
                new ChartPointDto("Retard / Annulés", absentOrCancelled, 0)
        );

        // Activité récente (non-médicale !)
        List<ActivityItemDto> activities = new ArrayList<>();
        for (RendezVous r : todayRdvs.stream().limit(6).toList()) {
            String title = switch (r.getStatut()) {
                case ARRIVE -> "Patient arrivé : " + r.getPatient().getNomComplet();
                case ANNULE -> "Rendez-vous annulé : " + r.getPatient().getNomComplet();
                case TERMINE -> "Consultation terminée : " + r.getPatient().getNomComplet();
                default -> "Rendez-vous : " + r.getPatient().getNomComplet();
            };
            activities.add(new ActivityItemDto("RDV_" + r.getStatut().name(), title,
                    r.getPraticien().getNomComplet() + " • " + r.getHeureDebut(), r.getUpdatedAt()));
        }
        for (Paiement p : paiementRepository.findTop50ByCabinetIdOrderByDatePaiementDesc(cabinetId).stream().limit(5).toList()) {
            activities.add(new ActivityItemDto("PAIEMENT",
                    "Paiement reçu (" + formatFcfa(p.getMontantFcfa()) + ")",
                    p.getFacture().getNumeroFacture() + " • " + labelForMode(p.getModePaiement()),
                    p.getDatePaiement()));
        }
        for (ClotureJournee c : clotureJourneeRepository.findByCabinetIdOrderByDateClotureDesc(cabinetId).stream().limit(2).toList()) {
            activities.add(new ActivityItemDto("CLOTURE",
                    "Caisse clôturée (" + c.getDateCloture().format(SHORT_DATE) + ")",
                    formatFcfa(c.getTotalGeneralFcfa()) + " • " + c.getClotureParNom(),
                    c.getCreatedAt()));
        }
        activities.sort(Comparator.comparing(ActivityItemDto::timestamp, Comparator.nullsLast(Comparator.reverseOrder())));

        List<AgendaDtos.RendezVousDto> upcoming = rendezVousRepository
                .findByCabinetAndPeriod(cabinetId, today, today.plusDays(3), null, null).stream()
                .filter(r -> r.getStatut() == StatutRendezVous.PLANIFIE
                        || r.getStatut() == StatutRendezVous.ARRIVE
                        || r.getStatut() == StatutRendezVous.EN_RETARD)
                .limit(8)
                .map(rendezVousService::toRendezVousDto)
                .toList();

        return new DashboardOverviewDto(
                period,
                cabinet.getNom(),
                aboStatut,
                joursRestants,
                new KpiMetric(rdvTodayActive, String.valueOf(rdvTodayActive), deltaPercent(rdvTodayActive, rdvYesterdayActive), "vs hier (" + rdvYesterdayActive + ")"),
                new KpiMetric(patientsRecus, String.valueOf(patientsRecus), 0, "sur " + rdvTodayActive + " attendus"),
                new KpiMetric(patientsEnAttente, String.valueOf(patientsEnAttente), 0, "file active du jour"),
                new KpiMetric(caJour, formatFcfa(caJour), deltaPercent(caJour, caHier), "vs hier (" + formatFcfa(caHier) + ")"),
                new KpiMetric(impayeesMontant, formatFcfa(impayeesMontant), 0, impayees.size() + " facture(s) ouverte(s)"),
                new KpiMetric(tauxAbs, tauxAbs + " %", tauxAbs - prevTauxAbs, "période : " + periodLabel(period)),
                evolutionCa,
                consultationsParJour,
                new ArrayList<>(byPraticien.values()),
                repartitionPaiements,
                presenceVsAbsence,
                activities.stream().limit(10).toList(),
                upcoming
        );
    }

    private String normalizePeriod(String p) {
        if (p == null) return "7D";
        return switch (p.toUpperCase(Locale.ROOT)) {
            case "TODAY", "7D", "30D", "3M", "1Y" -> p.toUpperCase(Locale.ROOT);
            default -> "7D";
        };
    }

    private String periodLabel(String period) {
        return switch (period) {
            case "TODAY" -> "Aujourd'hui";
            case "7D" -> "7 derniers jours";
            case "30D" -> "30 derniers jours";
            case "3M" -> "3 derniers mois";
            case "1Y" -> "Année";
            default -> "7 derniers jours";
        };
    }

    private double deltaPercent(long current, long previous) {
        if (previous == 0) return current > 0 ? 100.0 : 0.0;
        return Math.round(((current - previous) * 1000.0) / previous) / 10.0;
    }

    private String formatFcfa(long amount) {
        NumberFormat nf = NumberFormat.getInstance(Locale.FRANCE);
        return nf.format(amount) + " FCFA";
    }

    private String labelForMode(ModePaiement mode) {
        return switch (mode) {
            case ESPECES -> "Espèces";
            case ORANGE_MONEY -> "Orange Money";
            case MTN_MOMO -> "MTN MoMo";
            case WAVE -> "Wave";
            case CARTE_BANCAIRE -> "Carte bancaire";
        };
    }
}
