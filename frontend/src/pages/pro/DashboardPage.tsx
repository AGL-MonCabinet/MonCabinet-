import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  BadgeCheck,
  CalendarPlus,
  CheckCircle2,
  Clock,
  FileText,
  Stethoscope,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiFetch } from '../../lib/api';
import { formatDateTimeFr, formatFcfa, formatTimeShort } from '../../lib/format';
import { DEMO_ACCESS_TOKEN, useAuthStore } from '../../stores/authStore';
import type { DashboardOverview, KpiMetric, RendezVous } from '../../types/api';
import { RdvStatusBadge } from '../../components/ui/Badge';
import { Badge as ShadcnBadge } from '../../components/ui/shadcn/badge';
import { Button } from '../../components/ui/Button';
import { Avatar, ErrorState } from '../../components/ui/DataFeedback';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/shadcn/card';
import { Skeleton } from '../../components/ui/shadcn/skeleton';
import { toast } from '../../components/ui/Toast';

type PeriodKey = 'TODAY' | '7D' | '30D' | '90D';

const PERIOD_OPTIONS: { key: PeriodKey; label: string; subtitle: string }[] = [
  { key: 'TODAY', label: "Aujourd'hui", subtitle: 'journée en cours' },
  { key: '7D', label: '7 jours', subtitle: '7 derniers jours' },
  { key: '30D', label: '30 jours', subtitle: '30 derniers jours' },
  { key: '90D', label: '90 jours', subtitle: '90 derniers jours' },
];

function createDemoDashboardOverview(period: string, cabinetNom: string): DashboardOverview {
  const metric = (value: number, formattedValue: string, deltaPercent = 0): KpiMetric => ({
    value,
    formattedValue,
    deltaPercent,
    subtitle: 'Donnée de démonstration',
  });

  return {
    period,
    cabinetNom,
    abonnementStatut: 'ESSAI',
    joursRestantsAbonnement: 24,
    rdvAujourdHui: metric(8, '8', 12),
    patientsRecus: metric(5, '5', 8),
    patientsEnAttente: metric(2, '2', -4),
    chiffreAffairesJour: metric(125000, '125 000 FCFA', 15),
    facturesImpayees: metric(3, '3', 0),
    tauxAbsence: metric(5, '5 %', -2),
    evolutionCa: [
      { label: 'Lun', value: 85000, secondaryValue: 62000 },
      { label: 'Mar', value: 112000, secondaryValue: 96000 },
      { label: 'Mer', value: 125000, secondaryValue: 88000 },
      { label: 'Jeu', value: 98000, secondaryValue: 105000 },
      { label: 'Ven', value: 140000, secondaryValue: 118000 },
    ],
    consultationsParJour: [
      { label: 'Lun', value: 7, secondaryValue: 5 },
      { label: 'Mar', value: 9, secondaryValue: 8 },
      { label: 'Mer', value: 8, secondaryValue: 6 },
      { label: 'Jeu', value: 6, secondaryValue: 7 },
      { label: 'Ven', value: 11, secondaryValue: 9 },
    ],
    repartitionPraticiens: [
      { praticienNom: 'Dr Aminata Diallo', specialite: 'Médecine générale', couleur: '#1B787B', consultations: 18 },
      { praticienNom: 'Dr Aya Kouassi', specialite: 'Pédiatrie', couleur: '#2F8A8D', consultations: 12 },
      { praticienNom: 'Dr Moussa Traoré', specialite: 'Cardiologie', couleur: '#53635D', consultations: 9 },
    ],
    repartitionPaiements: [
      { mode: 'ESPECES', label: 'Espèces', montantFcfa: 85000, count: 6 },
      { mode: 'ORANGE_MONEY', label: 'Orange Money', montantFcfa: 25000, count: 2 },
      { mode: 'WAVE', label: 'Wave', montantFcfa: 15000, count: 1 },
    ],
    presenceVsAbsence: [
      { label: 'Présents', value: 8, secondaryValue: 0 },
      { label: 'Absents', value: 1, secondaryValue: 0 },
    ],
    activiteRecente: [
      {
        type: 'CONSULTATION',
        titre: 'Consultation terminée',
        description: 'Awa Koné · Dr Aminata Diallo',
        timestamp: new Date().toISOString(),
      },
      {
        type: 'PAIEMENT',
        titre: 'Encaissement validé',
        description: '15 000 FCFA · Espèces',
        timestamp: new Date().toISOString(),
      },
      {
        type: 'RDV',
        titre: 'Patient arrivé à l’accueil',
        description: 'Serge Gnahoré · 08:30',
        timestamp: new Date().toISOString(),
      },
    ],
    prochainsRendezVous: [
      {
        id: 0,
        patientId: 0,
        patientNomComplet: 'Fatou Bamba',
        patientTelephone: '',
        praticienId: 0,
        praticienNomComplet: 'Dr Moussa Traoré',
        praticienSpecialite: 'Médecine générale',
        praticienCouleur: '#1B787B',
        creneauId: 0,
        motifId: null,
        motifLibelle: 'Consultation générale',
        dateRdv: new Date().toISOString().slice(0, 10),
        heureDebut: '09:00:00',
        heureFin: '09:30:00',
        statut: 'PLANIFIE',
        source: 'SECRETARIAT',
        notes: null,
        rappelEnvoye: false,
        factureId: null,
        factureStatut: null,
        arriveA: null,
        termineA: null,
      },
    ],
  };
}

export function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const hasRole = useAuthStore((s) => s.hasRole);
  const navigate = useNavigate();

  const [period, setPeriod] = useState<PeriodKey>('7D');
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyRdvId, setBusyRdvId] = useState<number | null>(null);

  const isDoctor = hasRole('PRATICIEN');
  const isSoloPractitioner = isDoctor && hasRole('RESPONSABLE');
  const isCashier = hasRole('CAISSIERE') && !hasRole('RESPONSABLE') && !isDoctor;
  const isAdmin = hasRole('RESPONSABLE');
  const isSecretaire = hasRole('SECRETAIRE');
  const isDemoMode = import.meta.env.DEV && accessToken === DEMO_ACCESS_TOKEN;

  const roleContext = isSoloPractitioner
    ? 'Tableau de bord praticien indépendant'
    : isDoctor
      ? 'Activité médicale'
      : isCashier
        ? 'Suivi de caisse'
        : isAdmin
          ? 'Pilotage du cabinet'
          : 'Accueil et rendez-vous';

  const periodMeta = useMemo(
    () => PERIOD_OPTIONS.find((item) => item.key === period) ?? PERIOD_OPTIONS[1],
    [period]
  );

  const load = async (p = period) => {
    setLoading(true);
    setError(null);
    if (isDemoMode) {
      setData(createDemoDashboardOverview(p, user?.cabinetNom || 'Cabinet Médical Les Palmiers'));
      setLoading(false);
      return;
    }

    try {
      const res = await apiFetch<DashboardOverview>(`/api/dashboard/overview?period=${p}`);
      setData(res);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(period);
  }, [period]);

  const markArrived = async (rdv: RendezVous) => {
    setBusyRdvId(rdv.id);
    if (isDemoMode) {
      setData((current) =>
        current
          ? {
              ...current,
              prochainsRendezVous: current.prochainsRendezVous.map((item) =>
                item.id === rdv.id ? { ...item, statut: 'ARRIVE', arriveA: new Date().toISOString() } : item
              ),
            }
          : current
      );
      toast.success('Patient arrivé', `${rdv.patientNomComplet} a été enregistré à l’accueil.`);
      setBusyRdvId(null);
      return;
    }

    try {
      await apiFetch(`/api/agenda/rendez-vous/${rdv.id}/arrivee`, { method: 'POST' });
      toast.success('Patient arrivé', `${rdv.patientNomComplet} a été enregistré à l’accueil.`);
      await load();
    } catch (e) {
      toast.error('Impossible de valider', (e as Error).message);
    } finally {
      setBusyRdvId(null);
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-4 w-72" />
          </div>
          <Skeleton className="h-9 w-64" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </div>
        <div className="grid gap-4 lg:grid-cols-7">
          <Skeleton className="h-80 rounded-xl lg:col-span-4" />
          <Skeleton className="h-80 rounded-xl lg:col-span-3" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return <ErrorState message={error ?? 'Données indisponibles'} onRetry={() => void load()} />;
  }

  // Unified all-in-one dashboard for solo independent practitioners
  if (isSoloPractitioner) {
    const publicProfileUrl = user?.cabinetSlug ? `/c/${user.cabinetSlug}` : '/';
    return (
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-[#1B787B]/20 bg-[#1B787B]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#1B787B] dark:border-[#76dcb4]/25 dark:bg-[#76dcb4]/10 dark:text-[#76dcb4]">
              <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Praticien indépendant · {data.cabinetNom}
            </div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
              Bonjour, {user?.prenom || user?.nomComplet}
            </h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Vos rendez-vous, votre caisse du jour et vos raccourcis au même endroit.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/pro/agenda">
              <Button variant="secondary" icon={<CalendarPlus className="h-4 w-4" />}>
                Créer un créneau
              </Button>
            </Link>
            <Link to="/pro/encaissement">
              <Button variant="primary" icon={<Wallet className="h-4 w-4" />}>
                Encaisser
              </Button>
            </Link>
          </div>
        </div>

        {/* 4 compact KPIs */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground">RDV aujourd&apos;hui</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">{data.rdvAujourdHui.formattedValue}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground">En attente</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">{data.patientsEnAttente.formattedValue}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground">Caisse du jour</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#1B787B] dark:text-[#76dcb4]">
                {data.chiffreAffairesJour.formattedValue}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground">Impayés</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">{data.facturesImpayees.formattedValue}</p>
            </CardContent>
          </Card>
        </div>

        {/* Single unified grid: Appointments + Cash & Shortcuts */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Today's Appointments */}
          <Card className="lg:col-span-8">
            <CardHeader className="flex flex-row items-center justify-between gap-3 pb-3">
              <div>
                <CardTitle className="text-base">Rendez-vous du jour</CardTitle>
                <CardDescription>Validez l&apos;arrivée ou démarrez une consultation en un clic.</CardDescription>
              </div>
              <Link to="/pro/agenda" className="inline-flex items-center gap-1 text-xs font-medium text-[#1B787B] hover:underline dark:text-[#76dcb4]">
                Tout l&apos;agenda <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>
            <CardContent className="divide-y divide-border p-0">
              {data.prochainsRendezVous.length === 0 ? (
                <div className="p-8 text-center text-sm text-muted-foreground">
                  Aucun rendez-vous prévu aujourd&apos;hui.
                </div>
              ) : (
                data.prochainsRendezVous.map((rdv) => (
                  <div key={rdv.id || `${rdv.heureDebut}-${rdv.patientNomComplet}`} className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="w-12 shrink-0 font-mono text-sm font-semibold tabular-nums text-foreground">
                        {formatTimeShort(rdv.heureDebut)}
                      </span>
                      <Avatar id={rdv.patientId} name={rdv.patientNomComplet} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">{rdv.patientNomComplet}</p>
                        <p className="truncate text-xs text-muted-foreground">{rdv.motifLibelle}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <RdvStatusBadge statut={rdv.statut} />
                      {rdv.statut === 'PLANIFIE' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          loading={busyRdvId === rdv.id}
                          onClick={() => void markArrived(rdv)}
                        >
                          Arrivé
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => navigate(`/pro/nouvelle-consultation?patientId=${rdv.patientId}&rdvId=${rdv.id}`)}
                      >
                        Consulter
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Right: Caisse du jour + Quick Shortcuts */}
          <div className="space-y-6 lg:col-span-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Wallet className="h-4 w-4 text-[#1B787B] dark:text-[#76dcb4]" /> Caisse du jour
                </CardTitle>
                <CardDescription>Répartition des encaissements.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  {data.repartitionPaiements.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Aucun encaissement enregistré.</p>
                  ) : (
                    data.repartitionPaiements.map((item) => (
                      <div key={item.mode} className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">{item.label}</span>
                        <span className="font-mono font-semibold tabular-nums">{formatFcfa(item.montantFcfa)}</span>
                      </div>
                    ))
                  )}
                </div>
                <div className="border-t border-border pt-3 flex items-center justify-between gap-2">
                  <Link to="/pro/caisse" className="text-xs font-medium text-muted-foreground hover:text-foreground">
                    Voir la caisse
                  </Link>
                  <Link to="/pro/encaissement" className="text-xs font-semibold text-[#1B787B] hover:underline dark:text-[#76dcb4]">
                    Nouvel encaissement →
                  </Link>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Raccourcis</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-2">
                <Link to="/pro/patients" className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm hover:border-[#1B787B] dark:hover:border-[#76dcb4]">
                  <span className="flex items-center gap-2"><Users className="h-4 w-4 text-muted-foreground" /> Mes patients</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
                </Link>
                <Link to="/pro/nouvelle-consultation" className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm hover:border-[#1B787B] dark:hover:border-[#76dcb4]">
                  <span className="flex items-center gap-2"><Stethoscope className="h-4 w-4 text-muted-foreground" /> Nouvelle consultation</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
                </Link>
                <Link to="/pro/ordonnances" className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm hover:border-[#1B787B] dark:hover:border-[#76dcb4]">
                  <span className="flex items-center gap-2"><FileText className="h-4 w-4 text-muted-foreground" /> Ordonnances</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
                </Link>
                <Link to={publicProfileUrl} className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm hover:border-[#1B787B] dark:hover:border-[#76dcb4]">
                  <span className="flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-muted-foreground" /> Ma fiche publique</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  const chartSeries = isDoctor ? data.consultationsParJour : data.evolutionCa;
  const hasChartData = chartSeries.some((point) => Number(point.value) > 0);

  const rankedItems = isDoctor
    ? data.repartitionPraticiens.map((item) => ({
        label: item.praticienNom,
        meta: item.specialite,
        value: item.consultations,
        formatted: `${item.consultations} cons.`,
      }))
    : data.repartitionPaiements.map((item) => ({
        label: item.label,
        meta: `${item.count} encaissement${item.count > 1 ? 's' : ''}`,
        value: item.montantFcfa,
        formatted: formatFcfa(item.montantFcfa),
      }));

  const maxRanked = Math.max(1, ...rankedItems.map((item) => item.value));

  return (
    <div className="space-y-6 animate-fade-in motion-reduce:animate-none">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
              Tableau de bord
            </h1>
            <ShadcnBadge
              variant={
                data.abonnementStatut === 'ACTIF'
                  ? 'success'
                  : data.abonnementStatut === 'ESSAI'
                    ? 'secondary'
                    : 'destructive'
              }
            >
              {data.abonnementStatut === 'ACTIF' ? (
                <BadgeCheck data-icon="inline-start" />
              ) : data.abonnementStatut === 'ESSAI' ? (
                <Clock data-icon="inline-start" />
              ) : (
                <AlertTriangle data-icon="inline-start" />
              )}
              {data.abonnementStatut === 'ESSAI'
                ? `Essai · ${data.joursRestantsAbonnement} j restants`
                : data.abonnementStatut === 'ACTIF'
                  ? 'Abonnement actif'
                  : 'Lecture seule'}
            </ShadcnBadge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {data.cabinetNom} · {roleContext} · {periodMeta.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Période d’analyse"
            className="inline-flex h-9 items-center rounded-lg bg-muted p-1"
          >
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                role="tab"
                aria-selected={period === opt.key}
                onClick={() => setPeriod(opt.key)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  period === opt.key
                    ? 'bg-background text-foreground shadow-subtle'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {isDoctor && (
            <Button
              size="sm"
              variant="primary"
              className="h-9"
              icon={<Stethoscope className="h-4 w-4" />}
              onClick={() => navigate('/pro/nouvelle-consultation')}
            >
              Nouvelle consultation
            </Button>
          )}
          {!isDoctor && (isSecretaire || isAdmin) && (
            <Button
              size="sm"
              variant="primary"
              className="h-9"
              icon={<CalendarPlus className="h-4 w-4" />}
              onClick={() => navigate('/pro/agenda')}
            >
              Nouveau RDV
            </Button>
          )}
          {(isCashier || isAdmin) && (
            <Button
              size="sm"
              variant={isDoctor || isAdmin ? 'secondary' : 'primary'}
              className="h-9"
              icon={<Wallet className="h-4 w-4" />}
              onClick={() => navigate('/pro/encaissement')}
            >
              Encaisser
            </Button>
          )}
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Rendez-vous du jour"
          value={data.rdvAujourdHui.formattedValue}
          delta={data.rdvAujourdHui.deltaPercent}
          hint="Planifiés sur la journée"
        />
        <MetricCard
          title="Patients en attente"
          value={data.patientsEnAttente.formattedValue}
          delta={data.patientsEnAttente.deltaPercent}
          hint="En file active"
        />
        {!isDoctor ? (
          <MetricCard
            title="Chiffre d’affaires"
            value={data.chiffreAffairesJour.formattedValue}
            delta={data.chiffreAffairesJour.deltaPercent}
            hint={periodMeta.label}
          />
        ) : (
          <MetricCard
            title="Patients reçus"
            value={data.patientsRecus.formattedValue}
            delta={data.patientsRecus.deltaPercent}
            hint={`Sur ${data.rdvAujourdHui.formattedValue} attendus`}
          />
        )}
        {isCashier || isAdmin ? (
          <MetricCard
            title="Factures impayées"
            value={data.facturesImpayees.formattedValue}
            delta={data.facturesImpayees.deltaPercent}
            hint="À régulariser"
          />
        ) : (
          <MetricCard
            title="Taux d’absence"
            value={data.tauxAbsence.formattedValue}
            delta={data.tauxAbsence.deltaPercent}
            hint={periodMeta.label}
          />
        )}
      </div>

      {/* Charts & Breakdown */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-4">
            <div className="space-y-1">
              <CardTitle className="text-[15px] font-semibold">
                {isDoctor ? 'Consultations' : 'Encaissements'}
              </CardTitle>
              <CardDescription className="text-xs">
                {isDoctor
                  ? `Volume quotidien sur les ${periodMeta.subtitle}`
                  : `Recettes enregistrées en FCFA · ${periodMeta.subtitle}`}
              </CardDescription>
            </div>
            {isAdmin && (
              <Link
                to="/pro/rapports"
                className="inline-flex items-center gap-1 rounded-md text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Rapports <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </CardHeader>
          <CardContent>
            <div className="h-[260px] w-full">
              {hasChartData ? (
                <ResponsiveContainer width="100%" height="100%">
                  {isDoctor ? (
                    <BarChart data={chartSeries} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                      <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="3 3" />
                      <XAxis
                        dataKey="label"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                      />
                      <Tooltip
                        cursor={{ fill: 'hsl(var(--muted) / 0.5)' }}
                        contentStyle={{
                          backgroundColor: 'hsl(var(--popover))',
                          borderColor: 'hsl(var(--border))',
                          borderRadius: '8px',
                          fontSize: '12px',
                          color: 'hsl(var(--popover-foreground))',
                        }}
                      />
                      <Bar
                        dataKey="value"
                        name="Consultations"
                        fill="hsl(var(--primary))"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={36}
                      />
                    </BarChart>
                  ) : (
                    <AreaChart data={chartSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="moncabinetRevenue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.18} />
                          <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="3 3" />
                      <XAxis
                        dataKey="label"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        width={60}
                        tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                        tickFormatter={(val: number) => (val >= 1000 ? `${Math.round(val / 1000)}k` : String(val))}
                      />
                      <Tooltip
                        formatter={(v: number) => formatFcfa(v)}
                        contentStyle={{
                          backgroundColor: 'hsl(var(--popover))',
                          borderColor: 'hsl(var(--border))',
                          borderRadius: '8px',
                          fontSize: '12px',
                          color: 'hsl(var(--popover-foreground))',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="value"
                        name="Recettes"
                        stroke="hsl(var(--primary))"
                        strokeWidth={2}
                        fill="url(#moncabinetRevenue)"
                      />
                    </AreaChart>
                  )}
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 px-4 text-center">
                  <Clock className="h-5 w-5 text-muted-foreground" />
                  <p className="mt-2 text-sm font-medium text-foreground">
                    Aucune donnée sur cette période
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Les courbes s’afficheront dès les premières consultations ou encaissements validés.
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader className="pb-4">
            <CardTitle className="text-[15px] font-semibold">
              {isDoctor ? 'Répartition par praticien' : 'Canaux de paiement'}
            </CardTitle>
            <CardDescription className="text-xs">
              {isDoctor ? 'Volume de consultations par médecin' : 'Ventilation des recettes encaissées'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {rankedItems.length === 0 ? (
              <div className="flex h-[200px] flex-col items-center justify-center rounded-lg border border-dashed border-border text-center">
                <p className="text-xs text-muted-foreground">Aucune répartition disponible.</p>
              </div>
            ) : (
              rankedItems.slice(0, 5).map((item, idx) => {
                const width = Math.max(4, Math.round((item.value / maxRanked) * 100));
                return (
                  <div key={idx} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">{item.label}</p>
                        {item.meta && (
                          <p className="truncate text-xs text-muted-foreground">{item.meta}</p>
                        )}
                      </div>
                      <span className="shrink-0 font-mono text-xs font-medium text-foreground tabular-nums">
                        {item.formatted}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className={`h-full rounded-full transition-[width] duration-300 ${
                          idx === 0 ? 'bg-primary' : 'bg-primary/45'
                        }`}
                        style={{ width: `${width}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* Queue & Activity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div className="space-y-1">
              <CardTitle className="text-[15px] font-semibold">
                File d’attente & prochains rendez-vous
              </CardTitle>
              <CardDescription className="text-xs">
                Actions directes selon votre poste
              </CardDescription>
            </div>
            <Link
              to="/pro/agenda"
              className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Voir l’agenda
            </Link>
          </CardHeader>
          <CardContent className="pt-0">
            {data.prochainsRendezVous.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-10 text-center">
                <CheckCircle2 className="h-5 w-5 text-primary" />
                <p className="mt-2 text-sm font-medium text-foreground">File d’attente vide</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Aucun rendez-vous en attente pour le moment.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {data.prochainsRendezVous.slice(0, 6).map((rdv) => (
                  <div
                    key={rdv.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar id={rdv.patientId} name={rdv.patientNomComplet} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {rdv.patientNomComplet}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          <span className="font-mono font-medium text-foreground tabular-nums">
                            {formatTimeShort(rdv.heureDebut)}
                          </span>{' '}
                          · {rdv.motifLibelle} · {rdv.praticienNomComplet}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <RdvStatusBadge statut={rdv.statut} />
                      {(isSecretaire || isAdmin) && rdv.statut === 'PLANIFIE' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          loading={busyRdvId === rdv.id}
                          onClick={() => void markArrived(rdv)}
                        >
                          Marquer arrivé
                        </Button>
                      )}
                      {isDoctor && (
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => navigate(`/pro/dossiers/${rdv.patientId}`)}
                        >
                          Dossier
                        </Button>
                      )}
                      {(isCashier || isAdmin) && rdv.factureId && rdv.factureStatut !== 'PAYEE' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => navigate(`/pro/encaissement?factureId=${rdv.factureId}`)}
                        >
                          Encaisser
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader className="pb-3">
            <CardTitle className="text-[15px] font-semibold">Activité récente</CardTitle>
            <CardDescription className="text-xs">Journal opérationnel du cabinet</CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            {data.activiteRecente.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                Aucune activité enregistrée récemment.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {data.activiteRecente.slice(0, 6).map((act, idx) => (
                  <div key={idx} className="flex items-start gap-3 py-2.5 first:pt-1 last:pb-0">
                    <div
                      className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground"
                      aria-hidden="true"
                    >
                      {act.type === 'PAIEMENT' ? (
                        <Wallet className="h-3.5 w-3.5" />
                      ) : act.type === 'CONSULTATION' ? (
                        <FileText className="h-3.5 w-3.5" />
                      ) : (
                        <Users className="h-3.5 w-3.5" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-foreground">{act.titre}</p>
                      <p className="line-clamp-1 text-xs text-muted-foreground">{act.description}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-muted-foreground/80">
                        {formatDateTimeFr(act.timestamp)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function MetricCard({
  title,
  value,
  delta,
  hint,
}: {
  title: string;
  value: string;
  delta: number;
  hint: string;
}) {
  return (
    <Card className="p-5">
      <p className="text-xs font-medium text-muted-foreground">{title}</p>
      <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-foreground tabular-nums">
        {value}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        {delta !== 0 ? (
          <span
            className={
              delta > 0
                ? 'font-medium text-primary'
                : 'font-medium text-destructive'
            }
          >
            {delta > 0 ? `+${delta}%` : `${delta}%`}
          </span>
        ) : null}
        {delta !== 0 ? ' vs période préc.' : hint}
      </p>
    </Card>
  );
}
