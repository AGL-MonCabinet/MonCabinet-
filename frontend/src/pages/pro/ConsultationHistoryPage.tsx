import { Activity, Bookmark as BookmarkIcon, Thermometer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FolderOpen, Plus, Search, Stethoscope } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatDateTimeFr } from '../../lib/format';
import type { Consultation } from '../../types/api';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/DataFeedback';

export function ConsultationHistoryPage() {
  const navigate = useNavigate();
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<Consultation[]>('/api/medical/consultations');
      setConsultations(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const filtered = consultations.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.patientNomComplet.toLowerCase().includes(q) ||
      c.motif.toLowerCase().includes(q) ||
      (c.diagnostic ?? '').toLowerCase().includes(q) ||
      c.praticienNomComplet.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-light-border bg-light-surface p-5 dark:border-dark-border dark:bg-dark-surface sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-semibold text-light-text-primary dark:text-dark-text-primary">
            Historique des consultations
          </h1>
          <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
            {consultations.length} comptes rendus médicaux archivés au cabinet.
          </p>
        </div>
        <Button
          variant="primary"
          icon={<Plus className="h-4 w-4" />}
          onClick={() => navigate('/pro/nouvelle-consultation')}
        >
          Nouvelle consultation
        </Button>
      </div>

      <div className="card-surface p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-light-text-muted dark:text-dark-text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrer par patient, diagnostic, motif ou praticien..."
            className="w-full rounded-xl border border-light-border bg-light-surface py-2 pl-9 pr-3 text-sm dark:border-dark-border dark:bg-dark-surface"
          />
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Stethoscope className="h-7 w-7" />}
          title="Aucune consultation correspondante"
          description="Aucun acte clinique ne correspond à vos critères."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((c) => (
            <div key={c.id} className="card-surface p-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-light-primary dark:text-dark-primary">
                      {formatDateTimeFr(c.dateConsultation)}
                    </span>
                    {c.typeConsultation && <Badge variant="secondary"><BookmarkIcon data-icon="inline-start" />{c.typeConsultation}</Badge>}
                    {c.tensionArterielle && <Badge variant="outline"><Activity data-icon="inline-start" />TA {c.tensionArterielle}</Badge>}
                    {c.temperatureC && <Badge variant="outline"><Thermometer data-icon="inline-start" />{c.temperatureC}°C</Badge>}
                  </div>
                  <h3 className="mt-1 font-display text-base font-bold text-light-text-primary dark:text-dark-text-primary">
                    {c.patientNomComplet} — {c.motif}
                  </h3>
                  <p className="text-xs text-light-text-secondary dark:text-dark-text-secondary">
                    {c.praticienNomComplet} · Diagnostic :{' '}
                    <strong className="text-light-text-primary dark:text-dark-text-primary">
                      {c.diagnostic ?? 'Non précisé'}
                    </strong>
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<FolderOpen className="h-3.5 w-3.5" />}
                  onClick={() => navigate(`/pro/dossiers/${c.patientId}`)}
                >
                  Ouvrir dossier
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
