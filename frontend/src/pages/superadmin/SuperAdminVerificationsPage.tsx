import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ClipboardCheck, Eye } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatDateFr } from '../../lib/format';
import type { CabinetDossierDetail, StatutDossierCabinet, VerificationOverview } from '../../types/api';
import { DossierStatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/DataFeedback';
import { Select, Textarea } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';
import { toast } from '../../components/ui/Toast';

export function SuperAdminVerificationsPage() {
  const [data, setData] = useState<VerificationOverview | null>(null);
  const [filter, setFilter] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [target, setTarget] = useState<CabinetDossierDetail | null>(null);
  const [decisionStatut, setDecisionStatut] = useState<StatutDossierCabinet>('APPROUVE');
  const [motif, setMotif] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async (st = filter) => {
    setLoading(true);
    setError(null);
    try {
      const qs = st ? `?statut=${st}` : '';
      const res = await apiFetch<VerificationOverview>(`/api/super-admin/verifications${qs}`);
      setData(res);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(filter);
  }, [filter]);

  const submitDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;
    setSaving(true);
    try {
      await apiFetch(`/api/super-admin/verifications/${target.id}/decision`, {
        method: 'POST',
        body: JSON.stringify({ statut: decisionStatut, motif: motif.trim() || null }),
      });
      toast.success('Dossier traité', `${target.cabinetNom} -> ${decisionStatut}`);
      setTarget(null);
      setMotif('');
      await load(filter);
    } catch (err) {
      toast.error('Erreur', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading && !data) return <Skeleton className="h-96 w-full" />;
  if (error || !data) return <ErrorState message={error ?? 'Erreur'} onRetry={() => void load()} />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="rounded-2xl border border-light-border bg-light-surface p-5 dark:border-dark-border dark:bg-dark-surface">
        <h1 className="font-display text-2xl font-semibold text-light-text-primary dark:text-dark-text-primary">
          Vérifications & Agréments Établissements
        </h1>
        <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
          Instruction réglementaire des dossiers RCCM, autorisations sanitaires et pièces d'identité.
        </p>
      </div>

      {/* 6 KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Total', value: data.kpis.total, code: '' },
          { label: 'Soumis', value: data.kpis.soumis, code: 'SOUMIS' },
          { label: 'En instruction', value: data.kpis.enVerification, code: 'EN_VERIFICATION' },
          { label: 'Pièces manquantes', value: data.kpis.documentsManquants, code: 'DOCUMENTS_MANQUANTS' },
          { label: 'Approuvés', value: data.kpis.approuves, code: 'APPROUVE' },
          { label: 'Rejetés', value: data.kpis.rejetes, code: 'REJETE' },
        ].map((k) => (
          <button
            key={k.label}
            type="button"
            onClick={() => setFilter(k.code)}
            className={`card-surface p-4 text-left transition-all ${
              filter === k.code ? 'ring-2 ring-light-primary dark:ring-dark-primary' : ''
            }`}
          >
            <p className="text-[11px] font-medium text-light-text-muted dark:text-dark-text-muted">{k.label}</p>
            <p className="mt-1 font-mono text-2xl font-semibold">{k.value}</p>
          </button>
        ))}
      </div>

      {data.dossiers.length === 0 ? (
        <EmptyState
          icon={<ClipboardCheck className="h-7 w-7" />}
          title="Aucun dossier dans cette file"
          description="Tous les dossiers filtrés ont été traités."
        />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-light-border bg-light-surface-2/70 text-xs uppercase text-light-text-muted dark:text-dark-text-muted dark:border-dark-border dark:bg-dark-surface-2/70">
                <tr>
                  <th className="px-4 py-3">N° Dossier</th>
                  <th className="px-4 py-3">Établissement</th>
                  <th className="px-4 py-3">Promoteur</th>
                  <th className="px-4 py-3">Date soumission</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-border dark:divide-dark-border">
                {data.dossiers.map((d) => (
                  <tr key={d.id} className="hover:bg-light-surface-2/40 dark:hover:bg-dark-surface-2/40">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-primary">{d.numeroDossier}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold">{d.cabinetNom}</p>
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            d.typePromoteur === 'PHYSIQUE'
                              ? 'bg-[#1B787B]/10 text-[#1B787B] dark:bg-[#76dcb4]/15 dark:text-[#76dcb4]'
                              : 'bg-zinc-100 text-zinc-600 dark:bg-white/[0.08] dark:text-zinc-300'
                          }`}
                        >
                          {d.typePromoteur === 'PHYSIQUE' ? 'Praticien seul' : 'Cabinet'}
                        </span>
                      </div>
                      <p className="text-xs text-light-text-muted dark:text-dark-text-muted">
                        {d.typeEtablissement} · {d.commune}, {d.ville}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-semibold">
                        {d.typePromoteur === 'MORALE' ? d.raisonSociale : d.promoteurNom}
                      </p>
                      <p className="text-light-text-muted dark:text-dark-text-muted">{d.documents.length} pièces jointes</p>
                    </td>
                    <td className="px-4 py-3 text-xs">{formatDateFr(d.dateSoumission)}</td>
                    <td className="px-4 py-3">
                      <DossierStatusBadge statut={d.statut} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        <Link to={`/super-admin/etablissements/${d.cabinetId}`}>
                          <Button size="sm" variant="secondary" icon={<Eye className="h-3.5 w-3.5" />}>
                            Dossier
                          </Button>
                        </Link>
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => {
                            setTarget(d);
                            setDecisionStatut('APPROUVE');
                            setMotif('');
                          }}
                        >
                          Statuer
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        title={`Décision sur ${target?.cabinetNom ?? ''}`}
        subtitle={target?.numeroDossier}
      >
        <form onSubmit={submitDecision} className="space-y-4">
          <Select
            label="Décision"
            value={decisionStatut}
            onChange={(e) => setDecisionStatut(e.target.value as StatutDossierCabinet)}
          >
            <option value="APPROUVE">Approuver et activer le cabinet</option>
            <option value="COMPLEMENT_DEMANDE">Demander un complément</option>
            <option value="DOCUMENTS_MANQUANTS">Signaler documents manquants</option>
            <option value="REJETE">Rejeter la demande</option>
          </Select>
          <Textarea
            label="Commentaire / Motif"
            rows={3}
            value={motif}
            onChange={(e) => setMotif(e.target.value)}
            placeholder="Instructions transmises à la page de suivi publique..."
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setTarget(null)}>
              Annuler
            </Button>
            <Button type="submit" variant="primary" icon={<CheckCircle2 className="h-4 w-4" />} loading={saving}>
              Enregistrer
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
