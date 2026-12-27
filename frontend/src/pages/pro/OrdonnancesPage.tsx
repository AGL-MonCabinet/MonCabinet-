import { BadgeCheck, Clock as ClockIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, FileCheck2, FilePlus2, Plus, Trash2 } from 'lucide-react';
import { apiFetch, downloadPdf } from '../../lib/api';
import { formatDateFr } from '../../lib/format';
import { useAuthStore } from '../../stores/authStore';
import type { Ordonnance, Patient } from '../../types/api';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ErrorState, Skeleton } from '../../components/ui/DataFeedback';
import { Input, Select, Textarea } from '../../components/ui/FormControls';
import { toast } from '../../components/ui/Toast';

interface MedLineDraft {
  medicament: string;
  posologie: string;
  duree: string;
  instructions: string;
}

export function OrdonnancesPage() {
  const [params] = useSearchParams();
  const user = useAuthStore((s) => s.user);

  const [ordonnances, setOrdonnances] = useState<Ordonnance[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedOrdo, setSelectedOrdo] = useState<Ordonnance | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Editor state
  const [patientId, setPatientId] = useState(params.get('patientId') ?? '');
  const [consultationId] = useState(params.get('consultationId') ?? '');
  const [instructionsGenerales, setInstructionsGenerales] = useState(
    'Prendre les médicaments après les repas. Respecter la durée complète du traitement.'
  );
  const [lignes, setLignes] = useState<MedLineDraft[]>([
    {
      medicament: 'Paracétamol 1000 mg comprimés',
      posologie: '1 comprimé matin, midi et soir en cas de douleur ou fièvre',
      duree: '5 jours',
      instructions: 'Espacer les prises de 6h minimum',
    },
  ]);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [ords, pats] = await Promise.all([
        apiFetch<Ordonnance[]>('/api/medical/ordonnances'),
        apiFetch<{ content: Patient[] }>('/api/patients?size=100'),
      ]);
      setOrdonnances(ords);
      setPatients(pats.content);
      if (!patientId && pats.content.length > 0) {
        setPatientId(String(pats.content[0].id));
      }
      if (ords.length > 0 && !selectedOrdo) {
        setSelectedOrdo(ords[0]);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const addLine = () =>
    setLignes([...lignes, { medicament: '', posologie: '', duree: '', instructions: '' }]);

  const removeLine = (idx: number) => setLignes(lignes.filter((_, i) => i !== idx));

  const updateLine = (idx: number, field: keyof MedLineDraft, value: string) => {
    setLignes(lignes.map((l, i) => (i === idx ? { ...l, [field]: value } : l)));
  };

  const createNewOrdonnance = async (e: React.FormEvent) => {
    e.preventDefault();
    const validLines = lignes.filter((l) => l.medicament.trim() && l.posologie.trim());
    if (!patientId || validLines.length === 0) {
      toast.error('Prescription incomplète', 'Ajoutez au moins un médicament et une posologie.');
      return;
    }
    setSaving(true);
    try {
      const created = await apiFetch<Ordonnance>('/api/medical/ordonnances', {
        method: 'POST',
        body: JSON.stringify({
          patientId: Number(patientId),
          consultationId: consultationId ? Number(consultationId) : null,
          instructionsGenerales,
          lignes: validLines.map((l, idx) => ({
            ordre: idx + 1,
            medicament: l.medicament,
            posologie: l.posologie,
            duree: l.duree || '7 jours',
            instructions: l.instructions || null,
          })),
        }),
      });
      toast.success('Ordonnance créée', `Référence ${created.numeroOrdonnance}`);
      setSelectedOrdo(created);
      await load();
    } catch (err) {
      toast.error('Erreur de création', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const signSelected = async (id: number) => {
    try {
      const signed = await apiFetch<Ordonnance>(`/api/medical/ordonnances/${id}/signer`, {
        method: 'POST',
      });
      setSelectedOrdo(signed);
      toast.success('Ordonnance signée', 'Signature électronique apposée et horodatée.');
      await load();
    } catch (err) {
      toast.error('Signature impossible', (err as Error).message);
    }
  };

  const activePatient = patients.find((p) => String(p.id) === patientId);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-light-border bg-light-surface p-5 dark:border-dark-border dark:bg-dark-surface sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-semibold text-light-text-primary dark:text-dark-text-primary">
            Rédaction & Gestion des Ordonnances
          </h1>
          <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
            Éditeur thérapeutique avec aperçu A4 en direct, signature électronique et export PDF.
          </p>
        </div>
      </div>

      {loading && ordonnances.length === 0 ? (
        <Skeleton className="h-96 w-full" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left: New Prescription Form + History */}
          <div className="space-y-6 xl:col-span-7">
            <form onSubmit={createNewOrdonnance} className="card-surface space-y-4 p-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-base font-bold">
                  <FilePlus2 className="h-4 w-4 text-light-primary" /> Nouvelle prescription
                </h2>
                <Button type="button" size="sm" variant="secondary" icon={<Plus className="h-3.5 w-3.5" />} onClick={addLine}>
                  Ajouter ligne
                </Button>
              </div>

              <Select label="Patient destinataire" value={patientId} onChange={(e) => setPatientId(e.target.value)}>
                {patients.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.nomComplet} ({p.telephone})
                  </option>
                ))}
              </Select>

              <div className="space-y-3">
                {lignes.map((line, idx) => (
                  <div
                    key={idx}
                    className="space-y-2 rounded-xl border border-light-border bg-light-surface-2/60 p-3 dark:border-dark-border dark:bg-dark-surface-2/60"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-light-primary dark:text-dark-primary">
                        Médicament #{idx + 1}
                      </span>
                      {lignes.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeLine(idx)}
                          className="text-rose-500 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Input
                        placeholder="DCI / Spécialité & dosage"
                        value={line.medicament}
                        onChange={(e) => updateLine(idx, 'medicament', e.target.value)}
                      />
                      <Input
                        placeholder="Durée (ex: 7 jours)"
                        value={line.duree}
                        onChange={(e) => updateLine(idx, 'duree', e.target.value)}
                      />
                    </div>
                    <Input
                      placeholder="Posologie (ex: 1 cp matin et soir)"
                      value={line.posologie}
                      onChange={(e) => updateLine(idx, 'posologie', e.target.value)}
                    />
                    <Input
                      placeholder="Instructions complémentaires (optionnel)"
                      value={line.instructions}
                      onChange={(e) => updateLine(idx, 'instructions', e.target.value)}
                    />
                  </div>
                ))}
              </div>

              <Textarea
                label="Recommandations générales"
                rows={2}
                value={instructionsGenerales}
                onChange={(e) => setInstructionsGenerales(e.target.value)}
              />

              <div className="flex justify-end">
                <Button type="submit" variant="primary" loading={saving}>
                  Enregistrer l'ordonnance
                </Button>
              </div>
            </form>

            {/* List of existing prescriptions */}
            <div className="card-surface overflow-hidden">
              <div className="border-b border-light-border px-5 py-3 dark:border-dark-border">
                <h3 className="font-display text-sm font-bold">
                  Ordonnances récentes ({ordonnances.length})
                </h3>
              </div>
              <div className="divide-y divide-light-border dark:divide-dark-border">
                {ordonnances.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setSelectedOrdo(o)}
                    className={`flex w-full items-center justify-between px-5 py-3 text-left transition-colors hover:bg-light-surface-2 dark:hover:bg-dark-surface-2 ${
                      selectedOrdo?.id === o.id ? 'bg-light-primary/5 dark:bg-dark-primary/10' : ''
                    }`}
                  >
                    <div>
                      <p className="font-mono text-xs font-bold text-light-primary dark:text-dark-primary">
                        {o.numeroOrdonnance} · {formatDateFr(o.dateOrdonnance)}
                      </p>
                      <p className="text-sm font-semibold text-light-text-primary dark:text-dark-text-primary">
                        {o.patientNomComplet}
                      </p>
                      <p className="text-xs text-light-text-muted dark:text-dark-text-muted">{o.lignes.length} médicaments</p>
                    </div>
                    <Badge variant={o.signee ? 'success' : 'warning'}>
  {o.signee ? <BadgeCheck data-icon="inline-start" /> : <ClockIcon data-icon="inline-start" />}
                      {o.signee ? 'Signée' : 'À signer'}
                    </Badge>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Live A4 Sheet Preview */}
          <div className="xl:col-span-5">
            <div className="sticky top-20 rounded-2xl border border-light-border bg-white p-7 text-slate-900 shadow-lg dark:border-dark-border">
              {selectedOrdo ? (
                <>
                  <div className="flex items-start justify-between border-b-2 border-brand-green pb-4">
                    <div>
                      <p className="font-display text-lg font-semibold text-brand-green">
                        {selectedOrdo.cabinetNom}
                      </p>
                      <p className="text-xs text-slate-500">{selectedOrdo.cabinetAdresse}</p>
                      <p className="text-xs text-slate-500">{selectedOrdo.cabinetTelephone}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-bold uppercase text-brand-green">Ordonnance Médicale</p>
                      <p className="font-mono text-xs font-semibold text-slate-700">
                        {selectedOrdo.numeroOrdonnance}
                      </p>
                      <p className="text-xs text-slate-500">{formatDateFr(selectedOrdo.dateOrdonnance)}</p>
                    </div>
                  </div>

                  <div className="my-4 rounded-xl bg-slate-50 p-3 text-xs">
                    <p>
                      <strong>Praticien :</strong> {selectedOrdo.praticienNomComplet} (
                      {selectedOrdo.praticienSpecialite})
                    </p>
                    <p className="mt-1">
                      <strong>Patient(e) :</strong> {selectedOrdo.patientNomComplet} · Tél.{' '}
                      {selectedOrdo.patientTelephone}
                    </p>
                  </div>

                  <div className="my-6 space-y-4">
                    {selectedOrdo.lignes.map((l) => (
                      <div key={l.id} className="border-b border-dashed border-slate-200 pb-3">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-bold text-slate-900">
                            {l.ordre}. {l.medicament}
                          </p>
                          <span className="rounded bg-[#E7F1F1] px-2 py-0.5 font-mono text-[11px] font-semibold text-brand-green">
                            {l.duree}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-700">{l.posologie}</p>
                        {l.instructions && <p className="text-[11px] italic text-slate-500">{l.instructions}</p>}
                      </div>
                    ))}
                  </div>

                  {selectedOrdo.instructionsGenerales && (
                    <p className="rounded-lg bg-amber-50 p-2.5 text-xs text-amber-900">
                      {selectedOrdo.instructionsGenerales}
                    </p>
                  )}

                  <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4">
                    <div>
                      {selectedOrdo.signee ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#E7F1F1] px-3 py-1 text-xs font-bold text-brand-green">
                          <FileCheck2 className="h-3.5 w-3.5" /> Signée électroniquement
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-amber-600">En attente de signature</span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {!selectedOrdo.signee && (
                        <Button size="sm" variant="primary" onClick={() => void signSelected(selectedOrdo.id)}>
                          Signer
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={<Download className="h-3.5 w-3.5" />}
                        onClick={() =>
                          void downloadPdf(
                            `/api/medical/ordonnances/${selectedOrdo.id}/pdf`,
                            `${selectedOrdo.numeroOrdonnance}.pdf`
                          )
                        }
                      >
                        Exporter PDF
                      </Button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-12 text-center text-xs text-slate-500">
                  Aperçu A4 pour {activePatient?.nomComplet ?? user?.cabinetNom}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
