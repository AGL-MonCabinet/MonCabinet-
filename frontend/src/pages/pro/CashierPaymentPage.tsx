import { useEffect, useState } from 'react';
import { BadgeCheck } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Download, Printer, ShieldCheck, Wallet } from 'lucide-react';
import { PaymentProviderIcon } from '../../components/ui/PaymentProviderIcon';
import { apiFetch, downloadPdf } from '../../lib/api';
import { formatDateFr, formatFcfa, labelModePaiement } from '../../lib/format';
import type { Facture, ModePaiement } from '../../types/api';
import { Badge, FactureStatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ErrorState, Skeleton } from '../../components/ui/DataFeedback';
import { Input, Textarea } from '../../components/ui/FormControls';
import { toast } from '../../components/ui/Toast';

const MODES: { value: ModePaiement; label: string; hint: string }[] = [
  { value: 'WAVE', label: 'Wave', hint: 'QR / Numéro Wave CI' },
  { value: 'ORANGE_MONEY', label: 'Orange Money', hint: '#144# / Marchand' },
  { value: 'MTN_MOMO', label: 'MTN MoMo', hint: '*133# / Wallet' },
  { value: 'ESPECES', label: 'Espèces', hint: 'Caisse comptoir' },
  { value: 'CARTE_BANCAIRE', label: 'Carte Bancaire', hint: 'TPE / Visa' },
];

export function CashierPaymentPage() {
  const [params] = useSearchParams();
  const initialFactureId = params.get('factureId');

  const [factures, setFactures] = useState<Facture[]>([]);
  const [selected, setSelected] = useState<Facture | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [montantFcfa, setMontantFcfa] = useState('');
  const [modePaiement, setModePaiement] = useState<ModePaiement>('WAVE');
  const [referenceTransaction, setReferenceTransaction] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = async (keepId?: number) => {
    setLoading(true);
    setError(null);
    try {
      const list = await apiFetch<Facture[]>('/api/facturation/factures');
      setFactures(list);
      const targetId = keepId ?? (initialFactureId ? Number(initialFactureId) : undefined);
      const chosen =
        (targetId ? list.find((f) => f.id === targetId) : undefined) ??
        list.find((f) => f.resteAPayerFcfa > 0) ??
        list[0] ??
        null;
      setSelected(chosen);
      if (chosen) {
        setMontantFcfa(String(chosen.resteAPayerFcfa > 0 ? chosen.resteAPayerFcfa : chosen.montantTotalFcfa));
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

  const handleSelectFacture = (f: Facture) => {
    setSelected(f);
    setMontantFcfa(String(f.resteAPayerFcfa > 0 ? f.resteAPayerFcfa : 0));
    setReferenceTransaction('');
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const amount = Number(montantFcfa);
    if (!amount || amount <= 0) {
      toast.error('Montant invalide', 'Indiquez un montant supérieur à 0 FCFA.');
      return;
    }
    setSubmitting(true);
    try {
      const updated = await apiFetch<Facture>(`/api/facturation/factures/${selected.id}/paiements`, {
        method: 'POST',
        body: JSON.stringify({
          montantFcfa: amount,
          modePaiement,
          referenceTransaction: referenceTransaction.trim() || null,
          notes: notes.trim() || null,
        }),
      });
      toast.success('Paiement enregistré', `${formatFcfa(amount)} via ${labelModePaiement(modePaiement)}`);
      await load(updated.id);
    } catch (err) {
      toast.error('Encaissement refusé', (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && factures.length === 0) return <Skeleton className="h-96 w-full" />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="rounded-2xl border border-light-border bg-light-surface p-5 dark:border-dark-border dark:bg-dark-surface">
        <h1 className="font-display text-2xl font-semibold text-light-text-primary dark:text-dark-text-primary">
          Guichet d'encaissement patient
        </h1>
        <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
          Détail des actes, part mutuelle, choix du canal Mobile Money / Espèces et reçu PDF immédiat.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Invoice selector */}
        <div className="card-surface overflow-hidden xl:col-span-4">
          <div className="border-b border-light-border px-4 py-3 dark:border-dark-border">
            <h2 className="font-display text-sm font-bold">Dossiers à encaisser</h2>
          </div>
          <div className="max-h-[540px] divide-y divide-light-border overflow-y-auto dark:divide-dark-border">
            {factures.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => handleSelectFacture(f)}
                className={`flex w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-light-surface-2 dark:hover:bg-dark-surface-2 ${
                  selected?.id === f.id ? 'bg-light-primary/5 dark:bg-dark-primary/10' : ''
                }`}
              >
                <div>
                  <p className="font-mono text-xs font-bold text-light-primary dark:text-dark-primary">
                    {f.numeroFacture}
                  </p>
                  <p className="text-sm font-semibold">{f.patientNomComplet}</p>
                  <p className="text-[11px] text-light-text-muted dark:text-dark-text-muted">{formatDateFr(f.dateEmission)}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-xs font-bold">{formatFcfa(f.resteAPayerFcfa)}</p>
                  <FactureStatusBadge statut={f.statut} />
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Center: Payment Form & Actes */}
        <div className="space-y-5 xl:col-span-5">
          {selected ? (
            <form onSubmit={handlePay} className="card-surface space-y-5 p-6">
              <div className="flex items-start justify-between border-b border-light-border pb-4 dark:border-dark-border">
                <div>
                  <p className="font-mono text-xs font-bold text-light-primary">{selected.numeroFacture}</p>
                  <h2 className="font-display text-xl font-bold">{selected.patientNomComplet}</h2>
                  <p className="text-xs text-light-text-muted dark:text-dark-text-muted">{selected.patientTelephone}</p>
                </div>
                <FactureStatusBadge statut={selected.statut} />
              </div>

              <div className="space-y-2 rounded-xl bg-light-surface-2 p-4 text-xs dark:bg-dark-surface-2">
                {selected.lignes.map((l) => (
                  <div key={l.id} className="flex justify-between">
                    <span>
                      {l.libelle} × {l.quantite}
                    </span>
                    <span className="font-mono font-semibold">{formatFcfa(l.montantLigneFcfa)}</span>
                  </div>
                ))}
                {selected.couvertureAssuranceLibelle && (
                  <div className="flex justify-between border-t border-border pt-2 text-primary font-medium">
                    <span>
                      Couverture {selected.couvertureAssuranceLibelle} ({selected.tauxCouverturePct}%)
                    </span>
                    <span className="font-mono">- {formatFcfa(selected.montantCouvertureFcfa)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-light-border pt-2 text-sm font-bold dark:border-dark-border">
                  <span>Reste à payer patient</span>
                  <span className="font-mono text-light-primary dark:text-dark-primary">
                    {formatFcfa(selected.resteAPayerFcfa)}
                  </span>
                </div>
              </div>

              {selected.resteAPayerFcfa > 0 ? (
                <>
                  <div>
                    <label className="mb-2 block text-xs font-semibold uppercase text-light-text-muted dark:text-dark-text-muted">
                      Mode de paiement
                    </label>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {MODES.map((m) => (
                        <button
                          key={m.value}
                          type="button"
                          onClick={() => setModePaiement(m.value)}
                          className={`rounded-xl border p-2.5 text-left transition-all ${
                            modePaiement === m.value
                              ? 'border-light-primary bg-light-primary/10 dark:border-dark-primary dark:bg-dark-primary/15'
                              : 'border-light-border bg-light-surface dark:border-dark-border dark:bg-dark-surface'
                          }`}
                        >
                          <p className="flex items-center gap-2 text-xs font-bold">
                            <PaymentProviderIcon mode={m.value} size="sm" /> {m.label}
                          </p>
                          <p className="mt-0.5 text-[10px] text-light-text-muted dark:text-dark-text-muted">{m.hint}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      label="Montant encaissé (FCFA)"
                      type="number"
                      min={1}
                      max={selected.resteAPayerFcfa}
                      value={montantFcfa}
                      onChange={(e) => setMontantFcfa(e.target.value)}
                    />
                    <Input
                      label="Référence transaction (Wave/OM/TPE)"
                      placeholder="Ex: WV-2026-99182"
                      value={referenceTransaction}
                      onChange={(e) => setReferenceTransaction(e.target.value)}
                    />
                  </div>

                  <Textarea
                    label="Notes de caisse (optionnel)"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />

                  <Button type="submit" variant="primary" className="w-full" icon={<Wallet className="h-4 w-4" />} loading={submitting}>
                    Valider l'encaissement de {formatFcfa(Number(montantFcfa) || 0)}
                  </Button>
                </>
              ) : (
                <div className="flex items-center gap-2 rounded-xl bg-brand-green/10 p-4 text-sm font-semibold text-brand-green dark:text-brand-green-light">
                  <CheckCircle2 className="h-5 w-5" /> Cette facture est intégralement soldée.
                </div>
              )}
            </form>
          ) : null}
        </div>

        {/* Right: Live Ticket Receipt Preview */}
        <div className="xl:col-span-3">
          {selected && (
            <div className="card-surface space-y-4 p-5">
              <div className="flex items-center justify-between border-b border-dashed border-light-border pb-3 dark:border-dark-border">
                <div>
                  <p className="font-mono text-[11px] uppercase text-light-text-muted dark:text-dark-text-muted">Reçu de paiement</p>
                  <p className="font-display text-base font-bold">{selected.numeroFacture}</p>
                </div>
                <ShieldCheck className="h-5 w-5 text-brand-green" />
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-light-text-muted dark:text-dark-text-muted">Patient</span>
                  <span className="font-semibold">{selected.patientNomComplet}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-light-text-muted dark:text-dark-text-muted">Total net</span>
                  <span className="font-mono font-bold">{formatFcfa(selected.montantTotalFcfa)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-light-text-muted dark:text-dark-text-muted">Déjà réglé</span>
                  <span className="font-mono font-bold text-brand-green dark:text-brand-green-light">{formatFcfa(selected.montantPayeFcfa)}</span>
                </div>
              </div>

              <div className="space-y-2 border-t border-light-border pt-3 dark:border-dark-border">
                <p className="text-[11px] font-bold uppercase text-light-text-muted dark:text-dark-text-muted">
                  Historique paiements ({selected.paiements.length})
                </p>
                {selected.paiements.map((p) => (
                  <div key={p.id} className="flex items-center justify-between rounded-lg bg-light-surface-2 p-2 text-xs dark:bg-dark-surface-2">
                    <div>
                      <Badge variant="success"><BadgeCheck data-icon="inline-start" />{labelModePaiement(p.modePaiement)}</Badge>
                      <p className="mt-1 font-mono font-bold">{formatFcfa(p.montantFcfa)}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={<Download className="h-3.5 w-3.5" />}
                      onClick={() =>
                        void downloadPdf(`/api/facturation/paiements/${p.id}/recu-pdf`, `recu-${p.id}.pdf`)
                      }
                    >
                      PDF
                    </Button>
                  </div>
                ))}
                {selected.paiements.length === 0 && (
                  <p className="flex items-center gap-1.5 text-xs text-light-text-muted dark:text-dark-text-muted">
                    <Printer className="h-3.5 w-3.5" /> Le reçu PDF sera généré dès l'encaissement.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
