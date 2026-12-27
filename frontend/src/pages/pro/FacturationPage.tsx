import { Bookmark as BookmarkIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, Download, Plus, Receipt, Search, Trash2, Wallet } from 'lucide-react';
import { apiFetch, downloadPdf } from '../../lib/api';
import { formatDateFr, formatFcfa } from '../../lib/format';
import type { Facture, Patient, StatutFacture, TarifPublic } from '../../types/api';
import { Badge, FactureStatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/DataFeedback';
import { Input, Select, Textarea } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';
import { toast } from '../../components/ui/Toast';

export function FacturationPage() {
  const navigate = useNavigate();
  const [factures, setFactures] = useState<Facture[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [tarifs, setTarifs] = useState<TarifPublic[]>([]);
  const [statut, setStatut] = useState<StatutFacture | ''>('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    patientId: '',
    couvertureAssuranceLibelle: '',
    tauxCouverturePct: '0',
    notes: '',
    lignes: [{ libelle: 'Consultation médicale', quantite: 1, prixUnitaireFcfa: 15000 }],
  });

  const load = async (st = statut, q = search) => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (st) qs.set('statut', st);
      if (q.trim()) qs.set('search', q.trim());
      const [facs, pats, tars] = await Promise.all([
        apiFetch<Facture[]>(`/api/facturation/factures?${qs.toString()}`),
        apiFetch<{ content: Patient[] }>('/api/patients?size=100'),
        apiFetch<TarifPublic[]>('/api/admin/tarifs'),
      ]);
      setFactures(facs);
      setPatients(pats.content);
      setTarifs(tars);
      if (!form.patientId && pats.content.length > 0) {
        setForm((f) => ({ ...f, patientId: String(pats.content[0].id) }));
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(statut, search);
  }, [statut]);

  const addActeFromTarif = (tarifId: string) => {
    const t = tarifs.find((x) => String(x.id) === tarifId);
    if (!t) return;
    setForm((f) => ({
      ...f,
      lignes: [...f.lignes, { libelle: t.libelle, quantite: 1, prixUnitaireFcfa: t.tarifFcfa }],
    }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.patientId || form.lignes.length === 0) {
      toast.error('Facture incomplète', 'Ajoutez au moins un acte.');
      return;
    }
    setSaving(true);
    try {
      const created = await apiFetch<Facture>('/api/facturation/factures', {
        method: 'POST',
        body: JSON.stringify({
          patientId: Number(form.patientId),
          couvertureAssuranceLibelle: form.couvertureAssuranceLibelle || null,
          tauxCouverturePct: Number(form.tauxCouverturePct) || 0,
          notes: form.notes || null,
          lignes: form.lignes,
        }),
      });
      toast.success('Facture émise', `${created.numeroFacture} · ${formatFcfa(created.montantTotalFcfa)}`);
      setCreateOpen(false);
      await load();
    } catch (err) {
      toast.error('Émission échouée', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const totalBrut = form.lignes.reduce((acc, l) => acc + l.quantite * l.prixUnitaireFcfa, 0);
  const taux = Math.min(100, Math.max(0, Number(form.tauxCouverturePct) || 0));
  const netPatient = Math.round(totalBrut * (1 - taux / 100));

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-light-border bg-light-surface p-5 dark:border-dark-border dark:bg-dark-surface sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-semibold text-light-text-primary dark:text-dark-text-primary">
            Facturation & Tiers-Payant
          </h1>
          <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
            Émission des factures actes médicaux, part mutuelle et encaissements.
          </p>
        </div>
        <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
          Nouvelle facture
        </Button>
      </div>

      {/* Filters */}
      <div className="card-surface flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void load(statut, search);
          }}
          className="flex flex-1 items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-light-text-muted dark:text-dark-text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="N° facture ou nom patient..."
              className="w-full rounded-xl border border-light-border bg-light-surface py-2 pl-9 pr-3 text-sm dark:border-dark-border dark:bg-dark-surface"
            />
          </div>
          <Button type="submit" variant="secondary">
            Rechercher
          </Button>
        </form>
        <div className="flex flex-wrap gap-2">
          {[
            { value: '', label: 'Toutes' },
            { value: 'EN_ATTENTE', label: 'À encaisser' },
            { value: 'EN_RETARD', label: 'En retard' },
            { value: 'PAYEE', label: 'Soldées' },
          ].map((t) => (
            <button
              key={t.label}
              type="button"
              onClick={() => setStatut(t.value as StatutFacture | '')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                statut === t.value
                  ? 'bg-light-primary text-white dark:bg-dark-primary dark:text-dark-bg'
                  : 'bg-light-surface-2 text-light-text-secondary dark:text-dark-text-secondary dark:bg-dark-surface-2 dark:text-dark-text-secondary'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {loading && factures.length === 0 ? (
        <Skeleton className="h-72 w-full" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : factures.length === 0 ? (
        <EmptyState
          icon={<Receipt className="h-7 w-7" />}
          title="Aucune facture"
          description="Aucune facture ne correspond à votre sélection."
        />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-light-border bg-light-surface-2/70 text-xs uppercase text-light-text-muted dark:text-dark-text-muted dark:border-dark-border dark:bg-dark-surface-2/70">
                <tr>
                  <th className="px-4 py-3">N° Facture</th>
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Émission</th>
                  <th className="px-4 py-3">Assurance</th>
                  <th className="px-4 py-3 text-right">Net Patient</th>
                  <th className="px-4 py-3 text-right">Reste</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-border dark:divide-dark-border">
                {factures.map((f) => (
                  <tr key={f.id} className="hover:bg-light-surface-2/40 dark:hover:bg-dark-surface-2/40">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-light-primary dark:text-dark-primary">
                      {f.numeroFacture}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-light-text-primary dark:text-dark-text-primary">
                        {f.patientNomComplet}
                      </p>
                      <p className="font-mono text-xs text-light-text-muted dark:text-dark-text-muted">{f.patientTelephone}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">{formatDateFr(f.dateEmission)}</td>
                    <td className="px-4 py-3">
                      {f.couvertureAssuranceLibelle ? (
                        <Badge variant="outline">
  <BookmarkIcon data-icon="inline-start" />
  {f.couvertureAssuranceLibelle} ({f.tauxCouverturePct}%)
</Badge>
                      ) : (
                        <span className="text-xs text-light-text-muted dark:text-dark-text-muted">Privé 100%</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold">
                      {formatFcfa(f.montantTotalFcfa)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-amber-600 dark:text-amber-400">
                      {formatFcfa(f.resteAPayerFcfa)}
                    </td>
                    <td className="px-4 py-3">
                      <FactureStatusBadge statut={f.statut} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        {f.resteAPayerFcfa > 0 && (
                          <Button
                            size="sm"
                            variant="primary"
                            icon={<Wallet className="h-3.5 w-3.5" />}
                            onClick={() => navigate(`/pro/encaissement?factureId=${f.id}`)}
                          >
                            Encaisser
                          </Button>
                        )}
                        {f.paiements.length > 0 && (
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={<Download className="h-3.5 w-3.5" />}
                            onClick={() =>
                              void downloadPdf(
                                `/api/facturation/paiements/${f.paiements[0].id}/recu-pdf`,
                                `recu-${f.numeroFacture}.pdf`
                              )
                            }
                          >
                            Reçu
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Create Invoice */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Émettre une facture" size="lg">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              label="Patient"
              value={form.patientId}
              onChange={(e) => setForm({ ...form, patientId: e.target.value })}
            >
              {patients.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {p.nomComplet}
                </option>
              ))}
            </Select>
            <Select label="Ajouter depuis le barème" value="" onChange={(e) => addActeFromTarif(e.target.value)}>
              <option value="">+ Choisir un acte...</option>
              {tarifs.map((t) => (
                <option key={t.id} value={String(t.id)}>
                  {t.libelle} — {formatFcfa(t.tarifFcfa)}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-2 rounded-xl border border-light-border bg-light-surface-2/60 p-3 dark:border-dark-border dark:bg-dark-surface-2/60">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-light-text-muted dark:text-dark-text-muted">Actes facturés</span>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() =>
                  setForm({
                    ...form,
                    lignes: [...form.lignes, { libelle: '', quantite: 1, prixUnitaireFcfa: 5000 }],
                  })
                }
              >
                + Ligne libre
              </Button>
            </div>
            {form.lignes.map((l, idx) => (
              <div key={idx} className="grid grid-cols-12 items-center gap-2">
                <input
                  className="col-span-6 rounded-lg border border-light-border bg-light-surface px-2.5 py-1.5 text-xs dark:border-dark-border dark:bg-dark-surface"
                  placeholder="Libellé acte"
                  value={l.libelle}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      lignes: form.lignes.map((x, i) => (i === idx ? { ...x, libelle: e.target.value } : x)),
                    })
                  }
                />
                <input
                  type="number"
                  min={1}
                  className="col-span-2 rounded-lg border border-light-border bg-light-surface px-2 py-1.5 text-xs dark:border-dark-border dark:bg-dark-surface"
                  value={l.quantite}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      lignes: form.lignes.map((x, i) =>
                        i === idx ? { ...x, quantite: Number(e.target.value) || 1 } : x
                      ),
                    })
                  }
                />
                <input
                  type="number"
                  min={0}
                  className="col-span-3 rounded-lg border border-light-border bg-light-surface px-2 py-1.5 font-mono text-xs dark:border-dark-border dark:bg-dark-surface"
                  value={l.prixUnitaireFcfa}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      lignes: form.lignes.map((x, i) =>
                        i === idx ? { ...x, prixUnitaireFcfa: Number(e.target.value) || 0 } : x
                      ),
                    })
                  }
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm({ ...form, lignes: form.lignes.filter((_, i) => i !== idx) })
                  }
                  className="col-span-1 text-rose-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Mutuelle / Assurance (optionnel)"
              placeholder="Ex: MUGEF-CI, AXA, NSIA"
              value={form.couvertureAssuranceLibelle}
              onChange={(e) => setForm({ ...form, couvertureAssuranceLibelle: e.target.value })}
            />
            <Input
              label="Taux prise en charge (%)"
              type="number"
              min={0}
              max={100}
              value={form.tauxCouverturePct}
              onChange={(e) => setForm({ ...form, tauxCouverturePct: e.target.value })}
            />
          </div>

          <div className="flex items-center justify-between rounded-xl bg-light-primary/5 p-3 text-sm dark:bg-dark-primary/10">
            <span className="flex items-center gap-2 font-medium">
              <CreditCard className="h-4 w-4 text-light-primary" /> Net à payer patient
            </span>
            <span className="font-mono text-lg font-semibold text-light-primary dark:text-dark-primary">
              {formatFcfa(netPatient)}
            </span>
          </div>

          <Textarea
            label="Notes"
            rows={2}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Émettre la facture
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
