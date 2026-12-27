import { useEffect, useState } from 'react';
import { BadgeCheck, Globe, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  Clock,
  MessageSquare,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Stethoscope,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { addDaysIso, formatDateFr, formatTimeShort, todayIso } from '../../lib/format';
import { useAuthStore } from '../../stores/authStore';
import type {
  CreneauPro,
  MotifPublic,
  Patient,
  PraticienPublic,
  RendezVous,
  StatutRendezVous,
} from '../../types/api';
import { Badge, RdvStatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Avatar, EmptyState, ErrorState, Skeleton } from '../../components/ui/DataFeedback';
import { Input, Select, Textarea } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';
import { toast } from '../../components/ui/Toast';

export function AgendaPage() {
  const hasRole = useAuthStore((s) => s.hasRole);
  const navigate = useNavigate();
  const canManageAgenda = hasRole('SECRETAIRE') || hasRole('RESPONSABLE');
  const isDoctor = hasRole('PRATICIEN');

  const [startDate, setStartDate] = useState(todayIso());
  const [rangeDays, setRangeDays] = useState<1 | 7>(7);
  const [praticienFilter, setPraticienFilter] = useState<string>('ALL');
  const [statutFilter, setStatutFilter] = useState<string>('ALL');

  const [praticiens, setPraticiens] = useState<PraticienPublic[]>([]);
  const [motifs, setMotifs] = useState<MotifPublic[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [rdvs, setRdvs] = useState<RendezVous[]>([]);
  const [creneaux, setCreneaux] = useState<CreneauPro[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  // Modals
  const [newRdvOpen, setNewRdvOpen] = useState(false);
  const [genSlotsOpen, setGenSlotsOpen] = useState(false);
  const [rdvForm, setRdvForm] = useState({
    patientId: '',
    creneauId: '',
    motifId: '',
    notes: '',
  });
  const [slotForm, setSlotForm] = useState({
    praticienId: '',
    dateDebut: todayIso(),
    dateFin: addDaysIso(todayIso(), 6),
    heureDebut: '08:00',
    heureFin: '17:00',
    dureeMinutes: '30',
    quota: '2',
  });
  const [submitting, setSubmitting] = useState(false);

  const endDate = addDaysIso(startDate, rangeDays - 1);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const pratParam = praticienFilter !== 'ALL' ? `&praticienId=${praticienFilter}` : '';
      const statutParam = statutFilter !== 'ALL' ? `&statut=${statutFilter}` : '';
      const [prats, mfs, pats, rdvRes, slotsRes] = await Promise.all([
        apiFetch<PraticienPublic[]>('/api/admin/praticiens'),
        apiFetch<MotifPublic[]>('/api/admin/motifs'),
        apiFetch<{ content: Patient[] }>('/api/patients?size=100'),
        apiFetch<RendezVous[]>(`/api/agenda/rendez-vous?start=${startDate}&end=${endDate}${pratParam}${statutParam}`),
        apiFetch<CreneauPro[]>(`/api/agenda/creneaux?start=${startDate}&end=${endDate}${pratParam}`),
      ]);
      setPraticiens(prats);
      setMotifs(mfs);
      setPatients(pats.content);
      setRdvs(rdvRes);
      setCreneaux(slotsRes);
      if (!slotForm.praticienId && prats.length > 0) {
        setSlotForm((f) => ({ ...f, praticienId: String(prats[0].id) }));
      }
      if (!rdvForm.motifId && mfs.length > 0) {
        setRdvForm((f) => ({ ...f, motifId: String(mfs[0].id) }));
      }
      if (!rdvForm.patientId && pats.content.length > 0) {
        setRdvForm((f) => ({ ...f, patientId: String(pats.content[0].id) }));
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, [startDate, rangeDays, praticienFilter, statutFilter]);

  const openSlots = creneaux.filter((c) => c.placesRestantes > 0 && c.statut === 'OUVERT');

  const handleCreateRdv = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rdvForm.patientId || !rdvForm.creneauId) {
      toast.error('Champs requis', 'Sélectionnez un patient et un créneau disponible.');
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch('/api/agenda/rendez-vous', {
        method: 'POST',
        body: JSON.stringify({
          patientId: Number(rdvForm.patientId),
          creneauId: Number(rdvForm.creneauId),
          motifId: rdvForm.motifId ? Number(rdvForm.motifId) : null,
          notes: rdvForm.notes || null,
        }),
      });
      toast.success('Rendez-vous créé', 'Le patient a été ajouté au planning.');
      setNewRdvOpen(false);
      await loadAll();
    } catch (err) {
      toast.error('Erreur de création', (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGenerateSlots = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch('/api/agenda/creneaux/generer', {
        method: 'POST',
        body: JSON.stringify({
          praticienId: Number(slotForm.praticienId),
          dateDebut: slotForm.dateDebut,
          dateFin: slotForm.dateFin,
          heureDebut: slotForm.heureDebut,
          heureFin: slotForm.heureFin,
          dureeMinutes: Number(slotForm.dureeMinutes),
          quota: Number(slotForm.quota),
        }),
      });
      toast.success('Créneaux générés', 'Le calendrier des créneaux ouverts a été mis à jour.');
      setGenSlotsOpen(false);
      await loadAll();
    } catch (err) {
      toast.error('Génération échouée', (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRdvAction = async (rdv: RendezVous, action: 'arrivee' | 'annuler' | 'sms' | StatutRendezVous) => {
    setBusyId(rdv.id);
    try {
      if (action === 'arrivee') {
        await apiFetch(`/api/agenda/rendez-vous/${rdv.id}/arrivee`, { method: 'POST' });
        toast.success('Arrivée confirmée', `${rdv.patientNomComplet} marqué arrivé (facture générée si applicable).`);
      } else if (action === 'annuler') {
        await apiFetch(`/api/agenda/rendez-vous/${rdv.id}/annuler`, { method: 'POST' });
        toast.info('Rendez-vous annulé', `Le créneau a été libéré.`);
      } else if (action === 'sms') {
        const res = await apiFetch<{ message?: string }>(`/api/agenda/rendez-vous/${rdv.id}/rappel-sms`, {
          method: 'POST',
        });
        toast.success('Rappel SMS déclenché', res.message ?? 'Notification transmise au secrétariat SMS.');
      } else {
        await apiFetch(`/api/agenda/rendez-vous/${rdv.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ statut: action }),
        });
        toast.success('Statut mis à jour', `Passage en statut ${action}.`);
      }
      await loadAll();
    } catch (e) {
      toast.error('Action refusée', (e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const adjustQuota = async (slot: CreneauPro, delta: number) => {
    const newQuota = Math.max(slot.placesReservees, slot.quota + delta);
    try {
      await apiFetch(`/api/agenda/creneaux/${slot.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ quota: newQuota }),
      });
      toast.success('Quota ajusté', `${formatTimeShort(slot.heureDebut)} : quota ${newQuota}`);
      await loadAll();
    } catch (e) {
      toast.error('Erreur quota', (e as Error).message);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-light-border bg-light-surface p-5 dark:border-dark-border dark:bg-dark-surface lg:flex-row lg:items-center">
        <div>
          <h1 className="font-display text-2xl font-semibold text-light-text-primary dark:text-dark-text-primary">
            Agenda & File d'attente médicale
          </h1>
          <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
            Planification multi-praticiens, gestion des quotas et accueil des patients.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" icon={<RefreshCw className="h-4 w-4" />} onClick={() => void loadAll()}>
            Actualiser
          </Button>
          {canManageAgenda && (
            <>
              <Button
                variant="secondary"
                icon={<SlidersHorizontal className="h-4 w-4" />}
                onClick={() => setGenSlotsOpen(true)}
              >
                Générer créneaux
              </Button>
              <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setNewRdvOpen(true)}>
                Nouveau RDV
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="card-surface flex flex-wrap items-center justify-between gap-4 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="rounded-xl border border-light-border bg-light-surface px-3 py-2 text-sm dark:border-dark-border dark:bg-dark-surface"
          />
          <div className="inline-flex rounded-xl border border-light-border bg-light-surface-2 p-1 dark:border-dark-border dark:bg-dark-surface-2">
            <button
              type="button"
              onClick={() => setRangeDays(1)}
              className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                rangeDays === 1 ? 'bg-light-primary text-white' : 'text-light-text-secondary dark:text-dark-text-secondary'
              }`}
            >
              Jour
            </button>
            <button
              type="button"
              onClick={() => setRangeDays(7)}
              className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                rangeDays === 7 ? 'bg-light-primary text-white' : 'text-light-text-secondary dark:text-dark-text-secondary'
              }`}
            >
              7 jours
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={praticienFilter}
            onChange={(e) => setPraticienFilter(e.target.value)}
            className="rounded-xl border border-light-border bg-light-surface px-3 py-2 text-sm dark:border-dark-border dark:bg-dark-surface"
          >
            <option value="ALL">Tous les praticiens</option>
            {praticiens.map((p) => (
              <option key={p.id} value={String(p.id)}>
                {p.nomComplet} ({p.specialite})
              </option>
            ))}
          </select>

          <select
            value={statutFilter}
            onChange={(e) => setStatutFilter(e.target.value)}
            className="rounded-xl border border-light-border bg-light-surface px-3 py-2 text-sm dark:border-dark-border dark:bg-dark-surface"
          >
            <option value="ALL">Tous les statuts</option>
            <option value="PLANIFIE">Planifié</option>
            <option value="ARRIVE">Arrivé</option>
            <option value="EN_CONSULTATION">En consultation</option>
            <option value="TERMINE">Terminé</option>
            <option value="EN_RETARD">En retard</option>
            <option value="ANNULE">Annulé</option>
          </select>
        </div>
      </div>

      {loading && rdvs.length === 0 ? (
        <Skeleton className="h-72 w-full" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadAll()} />
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          {/* Appointments Table */}
          <div className="card-surface overflow-hidden xl:col-span-2">
            <div className="flex items-center justify-between border-b border-light-border px-5 py-4 dark:border-dark-border">
              <h2 className="font-display text-base font-bold text-light-text-primary dark:text-dark-text-primary">
                Rendez-vous ({rdvs.length})
              </h2>
              <span className="text-xs text-light-text-muted dark:text-dark-text-muted">
                Du {formatDateFr(startDate)} au {formatDateFr(endDate)}
              </span>
            </div>

            {rdvs.length === 0 ? (
              <div className="p-8">
                <EmptyState
                  title="Aucun rendez-vous sur cette plage"
                  description="Modifiez les filtres ou planifiez un nouveau rendez-vous."
                  action={
                    canManageAgenda ? (
                      <Button variant="primary" onClick={() => setNewRdvOpen(true)}>
                        Planifier un RDV
                      </Button>
                    ) : undefined
                  }
                />
              </div>
            ) : (
              <div className="divide-y divide-light-border dark:divide-dark-border">
                {rdvs.map((rdv) => (
                  <div key={rdv.id} className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                    <div className="flex items-start gap-3">
                      <Avatar id={rdv.patientId} name={rdv.patientNomComplet} size="sm" />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-light-primary dark:text-dark-primary">
                            {formatDateFr(rdv.dateRdv)} · {formatTimeShort(rdv.heureDebut)}
                          </span>
                          <RdvStatusBadge statut={rdv.statut} />
                          <Badge variant="outline">{rdv.source === 'EN_LIGNE' ? <Globe data-icon="inline-start" /> : <Users data-icon="inline-start" />}{rdv.source === 'EN_LIGNE' ? 'Portail' : 'Secrétariat'}</Badge>
                        </div>
                        <p className="mt-1 text-sm font-bold text-light-text-primary dark:text-dark-text-primary">
                          {rdv.patientNomComplet}{' '}
                          <span className="font-mono text-xs font-normal text-light-text-muted dark:text-dark-text-muted">
                            {rdv.patientTelephone}
                          </span>
                        </p>
                        <p className="text-xs text-light-text-secondary dark:text-dark-text-secondary">
                          {rdv.praticienNomComplet} · {rdv.motifLibelle}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {canManageAgenda && rdv.statut === 'PLANIFIE' && (
                        <>
                          <Button
                            size="sm"
                            variant="primary"
                            icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                            loading={busyId === rdv.id}
                            onClick={() => void handleRdvAction(rdv, 'arrivee')}
                          >
                            Arrivé
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={<MessageSquare className="h-3.5 w-3.5" />}
                            loading={busyId === rdv.id}
                            onClick={() => void handleRdvAction(rdv, 'sms')}
                            title="Envoyer un rappel SMS"
                          >
                            SMS
                          </Button>
                        </>
                      )}
                      {isDoctor && (rdv.statut === 'ARRIVE' || rdv.statut === 'PLANIFIE') && (
                        <Button
                          size="sm"
                          variant="primary"
                          icon={<Stethoscope className="h-3.5 w-3.5" />}
                          loading={busyId === rdv.id}
                          onClick={async () => {
                            await handleRdvAction(rdv, 'EN_CONSULTATION');
                            navigate(`/pro/nouvelle-consultation?patientId=${rdv.patientId}&rdvId=${rdv.id}`);
                          }}
                        >
                          Consulter
                        </Button>
                      )}
                      {isDoctor && rdv.statut === 'EN_CONSULTATION' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => void handleRdvAction(rdv, 'TERMINE')}
                        >
                          Terminer
                        </Button>
                      )}
                      {canManageAgenda && rdv.statut !== 'ANNULE' && rdv.statut !== 'TERMINE' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          icon={<XCircle className="h-3.5 w-3.5 text-rose-500" />}
                          loading={busyId === rdv.id}
                          onClick={() => void handleRdvAction(rdv, 'annuler')}
                          title="Annuler le RDV"
                        />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Slots & Quotas Sidebar */}
          <div className="card-surface p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-light-text-primary dark:text-dark-text-primary">
                  Créneaux & Quotas
                </h2>
                <p className="text-xs text-light-text-secondary dark:text-dark-text-secondary">
                  {openSlots.length} créneaux disponibles
                </p>
              </div>
              <Calendar className="h-4 w-4 text-light-primary dark:text-dark-primary" />
            </div>

            <div className="max-h-[480px] space-y-2.5 overflow-y-auto pr-1">
              {creneaux.slice(0, 20).map((slot) => (
                <div
                  key={slot.id}
                  className="flex items-center justify-between rounded-xl border border-light-border bg-light-surface-2/60 p-3 dark:border-dark-border dark:bg-dark-surface-2/60"
                >
                  <div>
                    <p className="font-mono text-xs font-bold text-light-text-primary dark:text-dark-text-primary">
                      {formatDateFr(slot.dateCreneau)} · {formatTimeShort(slot.heureDebut)} -{' '}
                      {formatTimeShort(slot.heureFin)}
                    </p>
                    <p className="text-[11px] text-light-text-secondary dark:text-dark-text-secondary">
                      {slot.praticienNomComplet}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge variant={slot.placesRestantes > 0 ? 'success' : 'warning'}>
  {slot.placesRestantes > 0 ? <BadgeCheck data-icon="inline-start" /> : <Clock data-icon="inline-start" />}
                      {slot.placesReservees}/{slot.quota}
                    </Badge>
                    {canManageAgenda && (
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => void adjustQuota(slot, -1)}
                          className="rounded-md border border-light-border px-1.5 py-0.5 text-xs font-bold hover:bg-light-surface dark:border-dark-border"
                        >
                          -
                        </button>
                        <button
                          type="button"
                          onClick={() => void adjustQuota(slot, 1)}
                          className="rounded-md border border-light-border px-1.5 py-0.5 text-xs font-bold hover:bg-light-surface dark:border-dark-border"
                        >
                          +
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {creneaux.length === 0 && (
                <div className="flex items-center gap-2 py-8 text-xs text-light-text-muted dark:text-dark-text-muted">
                  <Clock className="h-4 w-4" /> Aucun créneau généré sur cette période.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Nouveau RDV */}
      <Modal
        open={newRdvOpen}
        onClose={() => setNewRdvOpen(false)}
        title="Nouveau rendez-vous secrétariat"
        subtitle="Sélectionnez le patient et un créneau ouvert"
      >
        <form onSubmit={handleCreateRdv} className="space-y-4">
          <Select
            label="Patient"
            value={rdvForm.patientId}
            onChange={(e) => setRdvForm({ ...rdvForm, patientId: e.target.value })}
          >
            {patients.map((p) => (
              <option key={p.id} value={String(p.id)}>
                {p.nomComplet} ({p.telephone})
              </option>
            ))}
          </Select>

          <Select
            label="Créneau disponible"
            value={rdvForm.creneauId}
            onChange={(e) => setRdvForm({ ...rdvForm, creneauId: e.target.value })}
          >
            <option value="">-- Choisir un créneau --</option>
            {openSlots.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {formatDateFr(c.dateCreneau)} {formatTimeShort(c.heureDebut)} — {c.praticienNomComplet} (
                {c.placesRestantes} pl.)
              </option>
            ))}
          </Select>

          <Select
            label="Motif de consultation"
            value={rdvForm.motifId}
            onChange={(e) => setRdvForm({ ...rdvForm, motifId: e.target.value })}
          >
            {motifs.map((m) => (
              <option key={m.id} value={String(m.id)}>
                {m.libelle} ({m.dureeMinutes} min)
              </option>
            ))}
          </Select>

          <Textarea
            label="Notes d'accueil (optionnel)"
            rows={2}
            value={rdvForm.notes}
            onChange={(e) => setRdvForm({ ...rdvForm, notes: e.target.value })}
            placeholder="Patient recommandé par..., urgence modérée..."
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setNewRdvOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              Confirmer le RDV
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Générer créneaux */}
      <Modal
        open={genSlotsOpen}
        onClose={() => setGenSlotsOpen(false)}
        title="Générer des créneaux de consultation"
        subtitle="Crée automatiquement les plages horaires et quotas"
      >
        <form onSubmit={handleGenerateSlots} className="space-y-4">
          <Select
            label="Praticien"
            value={slotForm.praticienId}
            onChange={(e) => setSlotForm({ ...slotForm, praticienId: e.target.value })}
          >
            {praticiens.map((p) => (
              <option key={p.id} value={String(p.id)}>
                {p.nomComplet} — {p.specialite}
              </option>
            ))}
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Date début"
              type="date"
              value={slotForm.dateDebut}
              onChange={(e) => setSlotForm({ ...slotForm, dateDebut: e.target.value })}
            />
            <Input
              label="Date fin"
              type="date"
              value={slotForm.dateFin}
              onChange={(e) => setSlotForm({ ...slotForm, dateFin: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Heure début"
              type="time"
              value={slotForm.heureDebut}
              onChange={(e) => setSlotForm({ ...slotForm, heureDebut: e.target.value })}
            />
            <Input
              label="Heure fin"
              type="time"
              value={slotForm.heureFin}
              onChange={(e) => setSlotForm({ ...slotForm, heureFin: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Durée (min)"
              type="number"
              min={10}
              max={120}
              value={slotForm.dureeMinutes}
              onChange={(e) => setSlotForm({ ...slotForm, dureeMinutes: e.target.value })}
            />
            <Input
              label="Quota / créneau"
              type="number"
              min={1}
              max={10}
              value={slotForm.quota}
              onChange={(e) => setSlotForm({ ...slotForm, quota: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setGenSlotsOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              Générer
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
