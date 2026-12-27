import { BookOpen, HelpCircle, LifeBuoy, ShieldCheck } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';

export function AidePage() {
  const user = useAuthStore((s) => s.user);
  const roles = user?.roles ?? [];

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-in">
      <div className="rounded-2xl border border-light-border bg-light-surface p-6 dark:border-dark-border dark:bg-dark-surface">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-light-primary/10 text-light-primary dark:bg-dark-primary/15 dark:text-dark-primary">
            <HelpCircle className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-semibold text-light-text-primary dark:text-dark-text-primary">
              Centre d'aide & Bonnes pratiques
            </h1>
            <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
              Guide opérationnel adapté à vos rôles actifs : {roles.join(', ') || 'Collaborateur'}.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="card-surface p-5">
          <h2 className="flex items-center gap-2 font-display text-base font-bold">
            <BookOpen className="h-4 w-4 text-light-primary" /> Règles métier essentielles
          </h2>
          <ul className="mt-3 space-y-2 text-xs text-light-text-secondary dark:text-dark-text-secondary">
            <li>• Marquer un patient <strong>Arrivé</strong> génère automatiquement la facture associée.</li>
            <li>• Un même patient ne peut pas réserver deux créneaux actifs le même jour.</li>
            <li>• Les créneaux utilisent un verrouillage de quota pour éviter tout surbooking.</li>
            <li>• La clôture de caisse verrouille la journée comptable jusqu'à réouverture motivée par le Responsable.</li>
          </ul>
        </div>

        <div className="card-surface p-5">
          <h2 className="flex items-center gap-2 font-display text-base font-bold">
            <ShieldCheck className="h-4 w-4 text-brand-green" /> Confidentialité & Loi 2013-450
          </h2>
          <ul className="mt-3 space-y-2 text-xs text-light-text-secondary dark:text-dark-text-secondary">
            <li>• Secret médical cloisonné : seuls les praticiens accèdent aux dossiers cliniques et ordonnances.</li>
            <li>• Chaque ouverture ou modification de dossier médical est tracée avec identité et horodatage.</li>
            <li>• Les données sont strictement isolées par établissement (<code className="font-mono">cabinet_id</code>).</li>
          </ul>
        </div>
      </div>

      <div className="card-surface flex items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-3">
          <LifeBuoy className="h-6 w-6 text-primary" />
          <div>
            <h3 className="font-display text-sm font-bold">Support plateforme MonCabinet Côte d'Ivoire</h3>
            <p className="text-xs text-light-text-secondary dark:text-dark-text-secondary">
              Assistance technique Abidjan · support@moncabinet.ci · +225 27 22 00 11 22
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
