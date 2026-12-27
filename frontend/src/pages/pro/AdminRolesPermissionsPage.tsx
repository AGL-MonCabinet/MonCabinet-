import { useEffect, useState } from 'react';
import { Lock, Save, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import type { RolePermissionRow } from '../../types/api';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ErrorState, Skeleton } from '../../components/ui/DataFeedback';
import { toast } from '../../components/ui/Toast';

export function AdminRolesPermissionsPage() {
  const [rows, setRows] = useState<RolePermissionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ rows: RolePermissionRow[] }>('/api/admin/permissions');
      setRows(res.rows);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const toggleCell = (idx: number, col: 'admin' | 'praticien' | 'secretaire' | 'caissiere') => {
    setRows((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [col]: !row[col] } : row))
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await apiFetch<{ rows: RolePermissionRow[] }>('/api/admin/permissions', {
        method: 'PUT',
        body: JSON.stringify({ rows }),
      });
      setRows(res.rows);
      toast.success('Matrice enregistrée', 'Les autorisations RBAC du cabinet ont été sauvegardées.');
    } catch (err) {
      toast.error('Sauvegarde échouée', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-light-border bg-light-surface p-5 dark:border-dark-border dark:bg-dark-surface sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-semibold text-light-text-primary dark:text-dark-text-primary">
              Rôles & Matrice des Permissions
            </h1>
            <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
              Cloisonnement strict entre accueil, facturation et secret médical (Loi 2013-450).
            </p>
          </div>
        </div>
        <Button variant="primary" icon={<Save className="h-4 w-4" />} loading={saving} onClick={handleSave}>
          Enregistrer la matrice
        </Button>
      </div>

      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-light-border bg-light-surface-2/70 text-xs uppercase text-light-text-muted dark:text-dark-text-muted dark:border-dark-border dark:bg-dark-surface-2/70">
                <tr>
                  <th className="px-5 py-3.5">Module / Permission</th>
                  <th className="px-4 py-3.5 text-center">Admin Cabinet</th>
                  <th className="px-4 py-3.5 text-center">Médecin</th>
                  <th className="px-4 py-3.5 text-center">Secrétaire</th>
                  <th className="px-4 py-3.5 text-center">Caissière</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-border dark:divide-dark-border">
                {rows.map((row, idx) => (
                  <tr key={row.key} className="hover:bg-light-surface-2/40 dark:hover:bg-dark-surface-2/40">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-light-text-primary dark:text-dark-text-primary">
                        {row.label}
                      </p>
                      <p className="font-mono text-[11px] text-light-text-muted dark:text-dark-text-muted">{row.key}</p>
                    </td>
                    {(['admin', 'praticien', 'secretaire', 'caissiere'] as const).map((col) => (
                      <td key={col} className="px-4 py-3.5 text-center">
                        <input
                          type="checkbox"
                          checked={row[col]}
                          onChange={() => toggleCell(idx, col)}
                          className="h-4 w-4 cursor-pointer accent-light-primary"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center gap-2 border-t border-light-border bg-light-surface-2/50 px-5 py-3 text-xs text-light-text-secondary dark:text-dark-text-secondary dark:border-dark-border dark:bg-dark-surface-2/50 dark:text-dark-text-secondary">
            <Lock className="h-3.5 w-3.5 text-light-primary" />
            <span>
              Garantie plateforme : le secret médical (<Badge variant="success"><Lock data-icon="inline-start" />Dossiers & Ordonnances</Badge>) reste
              verrouillé côté serveur au seul rôle <strong className="font-mono">PRATICIEN</strong>.
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
