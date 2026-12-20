import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  Plus,
  Stethoscope,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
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
import { Button } from '../../components/ui/Button';
import { Avatar, ErrorState, Skeleton } from '../../components/ui/DataFeedback';
import { toast } from '../../components/ui/Toast';

const PIE_COLORS = ['#1B787B', '#2F8A8D', '#5B3FD9', '#B45309', '#64748B'];

function createDemoDashboardOverview(period: string, cabinetNom: string): DashboardOverview {
  const metric = (value: number, formattedValue: string): KpiMetric => ({
    value,
    formattedValue,
    deltaPercent: 0,
    subtitle: 'Donnée de démonstration',
  });

  return {
    period,
    cabinetNom,
    abonnementStatut: 'ESSAI',
    joursRestantsAbonnement: 30,
    rdvAujourdHui: metric(8, '8'),
    patientsRecus: metric(5, '5'),
    patientsEnAttente: metric(2, '2'),
    chiffreAffairesJour: metric(125000, '125 000 FCFA'),
    facturesImpayees: metric(3, '3'),
    tauxAbsence: metric(5, '5 %'),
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
      { praticienNom: 'Dr Traoré', specialite: 'Médecine générale', couleur: '#1B787B', consultations: 18 },
      { praticienNom: 'Dr Koné', specialite: 'Pédiatrie', couleur: '#2F8A8D', consultations: 12 },
    ],
    repartitionPaiements: [
      { mode: 'ESPECES', label: 'Espèces', montantFcfa: 85000, count: 6 },
      { mode: 'ORANGE_MONEY', label: 'Mobile Money', montantFcfa: 40000, count: 3 },
    ],
    presenceVsAbsence: [
      { label: 'Présents', value: 8, secondaryValue: 0 },
      { label: 'Absents', value: 1, secondaryValue: 0 },
    ],
    activiteRecente: [
      {
        type: 'DEMO',
        titre: 'Mode test activé',
        description: 'Les informations affichées sont fictives.',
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

  const [period, setPeriod] = useState<'TODAY' | '7D' | '30D' | '90D'>('7D');
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyRdvId, setBusyRdvId] = useState<number | null>(null);

  const isDoctor = hasRole('PRATICIEN');
  const isCashier = hasRole('CAISSIERE') && !hasRole('RESPONSABLE') && !isDoctor;
  const isAdmin = hasRole('RESPONSABLE');
  const isSecretaire = hasRole('SECRETAIRE');
  const isDemoMode = import.meta.env.DEV && accessToken === DEMO_ACCESS_TOKEN;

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
      toast.success('Mode test', `${rdv.patientNomComplet} a été marqué comme arrivé.`);
      setBusyRdvId(null);
      return;
    }

    try {
      await apiFetch(`/api/agenda/rendez-vous/${rdv.id}/arrivee`, { method: 'POST' });
      toast.success('Patient arrivé', `${rdv.patientNomComplet} a été enregistré à l'accueil.`);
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
        <Skeleton className="h-24 w-full" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-80 lg:col-span-2" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return <ErrorState message={error ?? 'Données indisponibles'} onRetry={() => void load()} />;
  }

  const roleHeadline = isDoctor
    ? 'Mon activité médicale'
    : isCashier
      ? 'Tableau de bord Caisse & Encaissements'
      : isAdmin
        ? 'Pilotage global du cabinet'
        : 'Accueil & Accès secrétariat';

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Hero / Header */}
      <div className="relative isolate flex flex-col justify-between gap-5 overflow-hidden rounded-[1.75rem] border border-light-outline-variant bg-gradient-to-br from-light-primary-container via-white to-white p-6 shadow-card dark:border-dark-outline-variant dark:from-dark-primary-container dark:via-dark-surface-container-low dark:to-dark-surface-container sm:p-8 lg:flex-row lg:items-center">
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 -z-10 h-64 w-64 rounded-full border-[34px] border-light-primary/5 dark:border-dark-primary/10" />
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-light-primary/10 bg-white/70 px-3 py-1 text-xs font-semibold text-light-primary dark:border-dark-primary/20 dark:bg-dark-surface/40 dark:text-dark-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-green" />
              {roleHeadline}
            </span>
            <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Abonnement {data.abonnementStatut} · {data.joursRestantsAbonnement} j restants
            </span>
          </div>
          <h1 className="mt-3 font-display text-2xl font-semibold tracking-tight text-light-on-surface dark:text-dark-on-surface sm:text-3xl">
            Bonjour, {user?.nomComplet}
          </h1>
          <p className="mt-1 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {data.cabinetNom} — Synthèse temps réel de votre activité et file d'attente.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-light-outline-variant bg-white/80 p-1 dark:border-dark-outline-variant dark:bg-dark-surface-container">
            {(['TODAY', '7D', '30D', '90D'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary dark:focus-visible:ring-dark-secondary ${
                  period === p
                    ? 'bg-light-secondary text-light-on-secondary shadow-sm dark:bg-dark-secondary dark:text-dark-on-secondary'
                    : 'text-light-on-surface-variant hover:text-light-on-surface dark:text-dark-on-surface-variant dark:hover:text-dark-on-surface'
                }`}
              >
                {p === 'TODAY' ? "Aujourd'hui" : p}
              </button>
            ))}
          </div>

          {isDoctor && (
            <Button
              variant="secondary"
              icon={<Stethoscope className="h-4 w-4" />}
              onClick={() => navigate('/pro/nouvelle-consultation')}
            >
              Nouvelle consultation
            </Button>
          )}
          {(isCashier || isAdmin) && (
            <Button
              variant="secondary"
              icon={<Wallet className="h-4 w-4" />}
              onClick={() => navigate('/pro/encaissement')}
            >
              Encaisser
            </Button>
          )}
          {(isSecretaire || isAdmin) && (
            <Button
              variant="secondary"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => navigate('/pro/agenda')}
            >
              Nouveau RDV
            </Button>
          )}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Rendez-vous du jour"
          value={data.rdvAujourdHui.formattedValue}
          subtitle={data.rdvAujourdHui.subtitle}
          delta={data.rdvAujourdHui.deltaPercent}
          icon={Calendar}
          accent="emerald"
        />
        <KpiCard
          title="Patients en attente"
          value={data.patientsEnAttente.formattedValue}
          subtitle={data.patientsEnAttente.subtitle}
          delta={data.patientsEnAttente.deltaPercent}
          icon={Clock}
          accent="amber"
        />
        {!isDoctor ? (
          <KpiCard
            title="Chiffre d'affaires"
            value={data.chiffreAffairesJour.formattedValue}
            subtitle={data.chiffreAffairesJour.subtitle}
            delta={data.chiffreAffairesJour.deltaPercent}
            icon={TrendingUp}
            accent="green"
          />
        ) : (
          <KpiCard
            title="Patients reçus"
            value={data.patientsRecus.formattedValue}
            subtitle={data.patientsRecus.subtitle}
            delta={data.patientsRecus.deltaPercent}
            icon={UserCheck}
            accent="green"
          />
        )}
        {isCashier || isAdmin ? (
          <KpiCard
            title="Factures impayées"
            value={data.facturesImpayees.formattedValue}
            subtitle={data.facturesImpayees.subtitle}
            delta={data.facturesImpayees.deltaPercent}
            icon={CreditCard}
            accent="violet"
          />
        ) : (
          <KpiCard
            title="Taux d'absence"
            value={data.tauxAbsence.formattedValue}
            subtitle={data.tauxAbsence.subtitle}
            delta={data.tauxAbsence.deltaPercent}
            icon={Activity}
            accent="violet"
          />
        )}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-light-outline-variant bg-white p-5 shadow-card dark:border-dark-outline-variant dark:bg-dark-surface-container lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-light-on-surface dark:text-dark-on-surface">
                {isDoctor ? 'Consultations & Affluence' : 'Évolution des encaissements (FCFA)'}
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Tendance sur la période sélectionnée
              </p>
            </div>
            {isAdmin && (
              <Link
                to="/pro/rapports"
                className="inline-flex items-center gap-1 rounded-lg text-xs font-semibold text-light-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:text-dark-primary dark:focus-visible:ring-dark-primary"
              >
                Voir rapports <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {isDoctor ? (
                <BarChart data={data.consultationsParJour}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="value" name="Consultations" fill="#1B787B" radius={[6, 6, 0, 0]} />
                </BarChart>
              ) : (
                <AreaChart data={data.evolutionCa}>
                  <defs>
                    <linearGradient id="caGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1B787B" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#1B787B" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: number) => formatFcfa(v)} />
                  <Area
                    type="monotone"
                    dataKey="value"
                    name="Recettes"
                    stroke="#1B787B"
                    strokeWidth={2.5}
                    fill="url(#caGrad)"
                  />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-light-outline-variant bg-white p-5 shadow-card dark:border-dark-outline-variant dark:bg-dark-surface-container">
          <h2 className="font-display text-base font-bold text-light-on-surface dark:text-dark-on-surface">
            {isDoctor ? 'Répartition par praticien' : 'Canaux de paiement'}
          </h2>
          <p className="mb-4 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isDoctor ? 'Volume de consultations' : 'Espèces, Mobile Money & Carte'}
          </p>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={isDoctor ? data.repartitionPraticiens : data.repartitionPaiements}
                  dataKey={isDoctor ? 'consultations' : 'montantFcfa'}
                  nameKey={isDoctor ? 'praticienNom' : 'label'}
                  cx="50%"
                  cy="50%"
                  innerRadius={42}
                  outerRadius={68}
                  paddingAngle={3}
                >
                  {(isDoctor ? data.repartitionPraticiens : data.repartitionPaiements).map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v: number) => (isDoctor ? `${v} consultations` : formatFcfa(v))}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-2">
            {(isDoctor ? data.repartitionPraticiens : data.repartitionPaiements).slice(0, 4).map((item, i) => (
              <div key={i} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
                  />
                  {'praticienNom' in item ? item.praticienNom : item.label}
                </span>
                <span className="font-mono font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {'consultations' in item ? `${item.consultations} cons.` : formatFcfa(item.montantFcfa)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Split: Queue & Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-light-outline-variant bg-white p-5 shadow-card dark:border-dark-outline-variant dark:bg-dark-surface-container lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-light-on-surface dark:text-dark-on-surface">
                File d'attente & Prochains rendez-vous
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Action directe en un clic selon votre poste
              </p>
            </div>
            <Link
              to="/pro/agenda"
              className="text-xs font-semibold text-light-primary hover:underline dark:text-dark-primary"
            >
              Tout l'agenda →
            </Link>
          </div>

          {data.prochainsRendezVous.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-light-outline-variant py-10 text-center dark:border-dark-outline-variant">
              <CheckCircle2 className="h-8 w-8 text-light-primary/60 dark:text-dark-primary/60" />
              <p className="mt-2 text-sm font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Aucun rendez-vous en attente pour le moment.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {data.prochainsRendezVous.slice(0, 6).map((rdv) => (
                <div key={rdv.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={rdv.patientNomComplet} size="sm" />
                    <div>
                      <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                        {rdv.patientNomComplet}
                      </p>
                      <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        <span className="font-mono font-semibold text-light-primary dark:text-dark-primary">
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
        </div>

        <div className="rounded-2xl border border-light-outline-variant bg-white p-5 shadow-card dark:border-dark-outline-variant dark:bg-dark-surface-container">
          <h2 className="font-display text-base font-bold text-light-on-surface dark:text-dark-on-surface">
            Activité récente
          </h2>
          <p className="mb-4 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Journal opérationnel du cabinet
          </p>
          <div className="space-y-3.5">
            {data.activiteRecente.slice(0, 6).map((act, idx) => (
              <div key={idx} className="flex items-start gap-3">
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-light-surface-container text-light-primary dark:bg-dark-surface-container-high dark:text-dark-primary">
                  {act.type === 'PAIEMENT' ? (
                    <Wallet className="h-3.5 w-3.5" />
                  ) : act.type === 'CONSULTATION' ? (
                    <FileText className="h-3.5 w-3.5" />
                  ) : (
                    <Users className="h-3.5 w-3.5" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {act.titre}
                  </p>
                  <p className="line-clamp-2 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {act.description}
                  </p>
                  <p className="mt-0.5 text-[10px] text-light-on-surface-variant/75 dark:text-dark-on-surface-variant/75">
                    {formatDateTimeFr(act.timestamp)}
                  </p>
                </div>
              </div>
            ))}
            {data.activiteRecente.length === 0 && (
              <div className="flex items-center gap-2 text-xs text-light-on-surface-variant">
                <AlertCircle className="h-4 w-4" /> Aucune activité enregistrée récemment.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiCard({
  title,
  value,
  subtitle,
  delta,
  icon: Icon,
  accent,
}: {
  title: string;
  value: string;
  subtitle: string;
  delta: number;
  icon: typeof Calendar;
  accent: 'emerald' | 'amber' | 'green' | 'violet';
}) {
  const accentMap = {
    emerald: 'bg-light-primary/10 text-light-primary dark:bg-dark-primary/15 dark:text-dark-primary',
    amber: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    green: 'bg-brand-green/10 text-brand-green',
    violet: 'bg-brand-violet/10 text-brand-violet',
  };
  return (
    <div className="rounded-2xl border border-light-outline-variant bg-white p-5 shadow-card dark:border-dark-outline-variant dark:bg-dark-surface-container">
      <div className="flex items-start justify-between">
        <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {title}
        </span>
        <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${accentMap[accent]}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-2">
        <p className="font-mono text-2xl font-semibold text-light-on-surface dark:text-dark-on-surface">
          {value}
        </p>
        {delta !== 0 && (
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
              delta > 0
                ? 'bg-brand-green/10 text-brand-green dark:text-brand-green-light'
                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
            }`}
          >
            {delta > 0 ? `+${delta}%` : `${delta}%`}
          </span>
        )}
      </div>
      <p className="mt-1 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">{subtitle}</p>
    </div>
  );
}
