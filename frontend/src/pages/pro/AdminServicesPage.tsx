import { useEffect, useState } from 'react';
import { Clock, Plus, Tag } from 'lucide-react';
import { Bookmark as BookmarkIcon } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatFcfa } from '../../lib/format';
import type { MotifPublic, TarifPublic } from '../../types/api';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ErrorState, Skeleton } from '../../components/ui/DataFeedback';
import { Input } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';
import { toast } from '../../components/ui/Toast';

export function AdminServicesPage() {
  const [motifs, setMotifs] = useState<MotifPublic[]>([]);
  const [tarifs, setTarifs] = useState<TarifPublic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [motifModal, setMotifModal] = useState(false);
  const [editingMotif, setEditingMotif] = useState<MotifPublic | null>(null);
  const [motifForm, setMotifForm] = useState({ libelle: '', dureeMinutes: '30', tarifFcfa: '15000', actif: true });

  const [tarifModal, setTarifModal] = useState(false);
  const [editingTarif, setEditingTarif] = useState<TarifPublic | null>(null);
  const [tarifForm, setTarifForm] = useState({ code: '', libelle: '', tarifFcfa: '10000', actif: true });

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [mfs, trs] = await Promise.all([
        apiFetch<MotifPublic[]>('/api/admin/motifs'),
        apiFetch<TarifPublic[]>('/api/admin/tarifs'),
      ]);
      setMotifs(mfs);
      setTarifs(trs);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const saveMotif = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const body = JSON.stringify({
        libelle: motifForm.libelle,
        dureeMinutes: Number(motifForm.dureeMinutes) || 30,
        tarifFcfa: Number(motifForm.tarifFcfa) || 0,
        actif: motifForm.actif,
      });
      if (editingMotif) {
        await apiFetch(`/api/admin/motifs/${editingMotif.id}`, { method: 'PUT', body });
      } else {
        await apiFetch('/api/admin/motifs', { method: 'POST', body });
      }
      toast.success('Motif enregistré', motifForm.libelle);
      setMotifModal(false);
      await load();
    } catch (err) {
      toast.error('Erreur', (err as Error).message);
    }
  };

  const saveTarif = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const body = JSON.stringify({
        code: tarifForm.code,
        libelle: tarifForm.libelle,
        tarifFcfa: Number(tarifForm.tarifFcfa) || 0,
        actif: tarifForm.actif,
      });
      if (editingTarif) {
        await apiFetch(`/api/admin/tarifs/${editingTarif.id}`, { method: 'PUT', body });
      } else {
        await apiFetch('/api/admin/tarifs', { method: 'POST', body });
      }
      toast.success('Tarif enregistré', tarifForm.libelle);
      setTarifModal(false);
      await load();
    } catch (err) {
      toast.error('Erreur', (err as Error).message);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="rounded-2xl border border-light-border bg-light-surface p-5 dark:border-dark-border dark:bg-dark-surface">
        <h1 className="font-display text-2xl font-semibold text-light-text-primary dark:text-dark-text-primary">
          Catalogue des Motifs & Tarifs
        </h1>
        <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
          Prestations proposées à la prise de rendez-vous en ligne et nomenclature tarifaire de caisse.
        </p>
      </div>

      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Motifs */}
          <div className="card-surface overflow-hidden">
            <div className="flex items-center justify-between border-b border-light-border px-5 py-4 dark:border-dark-border">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-light-primary" />
                <h2 className="font-display text-base font-bold">Motifs de rendez-vous ({motifs.length})</h2>
              </div>
              <Button
                size="sm"
                variant="primary"
                icon={<Plus className="h-3.5 w-3.5" />}
                onClick={() => {
                  setEditingMotif(null);
                  setMotifForm({ libelle: '', dureeMinutes: '30', tarifFcfa: '15000', actif: true });
                  setMotifModal(true);
                }}
              >
                Ajouter
              </Button>
            </div>
            <div className="divide-y divide-light-border dark:divide-dark-border">
              {motifs.map((m) => (
                <div key={m.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="text-sm font-semibold">{m.libelle}</p>
                    <p className="text-xs text-light-text-muted dark:text-dark-text-muted">{m.dureeMinutes} min</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-bold text-light-primary dark:text-dark-primary">
                      {formatFcfa(m.tarifFcfa)}
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setEditingMotif(m);
                        setMotifForm({
                          libelle: m.libelle,
                          dureeMinutes: String(m.dureeMinutes),
                          tarifFcfa: String(m.tarifFcfa),
                          actif: true,
                        });
                        setMotifModal(true);
                      }}
                    >
                      Éditer
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Tarifs */}
          <div className="card-surface overflow-hidden">
            <div className="flex items-center justify-between border-b border-light-border px-5 py-4 dark:border-dark-border">
              <div className="flex items-center gap-2">
                <Tag className="h-4 w-4 text-primary" />
                <h2 className="font-display text-base font-bold">Nomenclature des actes ({tarifs.length})</h2>
              </div>
              <Button
                size="sm"
                variant="primary"
                icon={<Plus className="h-3.5 w-3.5" />}
                onClick={() => {
                  setEditingTarif(null);
                  setTarifForm({ code: '', libelle: '', tarifFcfa: '10000', actif: true });
                  setTarifModal(true);
                }}
              >
                Ajouter
              </Button>
            </div>
            <div className="divide-y divide-light-border dark:divide-dark-border">
              {tarifs.map((t) => (
                <div key={t.id} className="flex items-center justify-between px-5 py-3">
                  <div className="flex items-center gap-2.5">
                    <Badge variant="outline"><BookmarkIcon data-icon="inline-start" />{t.code}</Badge>
                    <p className="text-sm font-semibold">{t.libelle}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-bold">{formatFcfa(t.tarifFcfa)}</span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setEditingTarif(t);
                        setTarifForm({
                          code: t.code,
                          libelle: t.libelle,
                          tarifFcfa: String(t.tarifFcfa),
                          actif: true,
                        });
                        setTarifModal(true);
                      }}
                    >
                      Éditer
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <Modal open={motifModal} onClose={() => setMotifModal(false)} title="Motif de consultation">
        <form onSubmit={saveMotif} className="space-y-4">
          <Input
            label="Libellé"
            required
            value={motifForm.libelle}
            onChange={(e) => setMotifForm({ ...motifForm, libelle: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Durée (minutes)"
              type="number"
              min={10}
              value={motifForm.dureeMinutes}
              onChange={(e) => setMotifForm({ ...motifForm, dureeMinutes: e.target.value })}
            />
            <Input
              label="Tarif (FCFA)"
              type="number"
              min={0}
              value={motifForm.tarifFcfa}
              onChange={(e) => setMotifForm({ ...motifForm, tarifFcfa: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setMotifModal(false)}>
              Annuler
            </Button>
            <Button type="submit" variant="primary">
              Enregistrer
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={tarifModal} onClose={() => setTarifModal(false)} title="Acte médical tarifé">
        <form onSubmit={saveTarif} className="space-y-4">
          <Input
            label="Code acte (ex: CONS-GEN, ECG)"
            required
            value={tarifForm.code}
            onChange={(e) => setTarifForm({ ...tarifForm, code: e.target.value })}
          />
          <Input
            label="Libellé"
            required
            value={tarifForm.libelle}
            onChange={(e) => setTarifForm({ ...tarifForm, libelle: e.target.value })}
          />
          <Input
            label="Tarif unitaire (FCFA)"
            type="number"
            min={0}
            value={tarifForm.tarifFcfa}
            onChange={(e) => setTarifForm({ ...tarifForm, tarifFcfa: e.target.value })}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setTarifModal(false)}>
              Annuler
            </Button>
            <Button type="submit" variant="primary">
              Enregistrer
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
