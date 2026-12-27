import { BadgeCheck, Ban, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Power, Search, Users } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import type { PlatformUser } from '../../types/api';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Avatar, EmptyState, ErrorState, Skeleton } from '../../components/ui/DataFeedback';
import { toast } from '../../components/ui/Toast';

export function SuperAdminUsersPage() {
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await apiFetch<PlatformUser[]>('/api/super-admin/users');
      setUsers(list);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const toggleUser = async (u: PlatformUser) => {
    try {
      const updated = await apiFetch<PlatformUser>(`/api/super-admin/users/${u.id}/toggle`, {
        method: 'PATCH',
      });
      setUsers((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      toast.success('Compte mis à jour', `${updated.nomComplet} est désormais ${updated.actif ? 'actif' : 'suspendu'}.`);
    } catch (err) {
      toast.error('Action impossible', (err as Error).message);
    }
  };

  const filtered = users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      u.nomComplet.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.cabinetNom.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="rounded-2xl border border-light-border bg-light-surface p-5 dark:border-dark-border dark:bg-dark-surface">
        <h1 className="font-display text-2xl font-semibold text-light-text-primary dark:text-dark-text-primary">
          Utilisateurs Plateforme ({users.length})
        </h1>
        <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
          Vue globale des comptes professionnels et patients avec suspension d'urgence.
        </p>
      </div>

      <div className="card-surface p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-light-text-muted dark:text-dark-text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par nom, email ou établissement..."
            className="w-full rounded-xl border border-light-border bg-light-surface py-2 pl-9 pr-3 text-sm dark:border-dark-border dark:bg-dark-surface"
          />
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : filtered.length === 0 ? (
        <EmptyState icon={<Users className="h-7 w-7" />} title="Aucun utilisateur" description="Aucun compte trouvé." />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-light-border bg-light-surface-2/70 text-xs uppercase text-light-text-muted dark:text-dark-text-muted dark:border-dark-border dark:bg-dark-surface-2/70">
                <tr>
                  <th className="px-4 py-3">Utilisateur</th>
                  <th className="px-4 py-3">Établissement</th>
                  <th className="px-4 py-3">Rôles</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-border dark:divide-dark-border">
                {filtered.map((u) => (
                  <tr key={u.id} className="hover:bg-light-surface-2/40 dark:hover:bg-dark-surface-2/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar id={u.id} name={u.nomComplet} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{u.nomComplet}</p>
                          <p className="truncate text-xs text-light-text-muted dark:text-dark-text-muted">
                            {u.email} · {u.telephone}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium">{u.cabinetNom}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {u.roles.map((r) => (
                          <Badge key={r} variant={r === 'SUPER_ADMIN' ? 'secondary' : 'outline'}>
  <ShieldCheck data-icon="inline-start" />
                            {r}
                          </Badge>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={u.actif ? 'success' : 'destructive'}>{u.actif ? <BadgeCheck data-icon="inline-start" /> : <Ban data-icon="inline-start" />}{u.actif ? 'Actif' : 'Suspendu'}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {!u.roles.includes('SUPER_ADMIN') && (
                        <Button
                          size="sm"
                          variant={u.actif ? 'secondary' : 'primary'}
                          icon={<Power className="h-3.5 w-3.5" />}
                          onClick={() => void toggleUser(u)}
                        >
                          {u.actif ? 'Suspendre' : 'Réactiver'}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
