import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../lib/api';
import { PlatformSettings } from '../../types/api';
import { ErrorState, Skeleton } from '../../components/ui/DataFeedback';
import { AvatarPicker } from '../../components/ui/AvatarPicker';
import { useAuthStore } from '../../stores/authStore';
import { toast } from '../../stores/toastStore';

export const SuperAdminSettingsPage: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['platform-settings'],
    queryFn: () => apiFetch<PlatformSettings>('/api/super-admin/platform-settings'),
  });
  const [registrationEnabled, setRegistrationEnabled] = useState(true);
  const [supportEmail, setSupportEmail] = useState('');

  useEffect(() => {
    if (!data) return;
    setRegistrationEnabled(data.cabinetRegistrationEnabled);
    setSupportEmail(data.supportEmail);
  }, [data]);

  const update = useMutation({
    mutationFn: (payload: Pick<PlatformSettings, 'cabinetRegistrationEnabled' | 'supportEmail'>) =>
      apiFetch<PlatformSettings>('/api/super-admin/platform-settings', {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['platform-settings'], updated);
      toast.success('Paramètres enregistrés', 'Les changements sont appliqués à la plateforme.');
    },
    onError: () => toast.error('Enregistrement impossible', 'Vérifiez les champs et réessayez.'),
  });

  if (isLoading) return <div className="space-y-4"><Skeleton className="h-24" /><Skeleton className="h-48" /></div>;
  if (isError || !data) return <ErrorState message="Impossible de charger les paramètres plateforme." onRetry={() => void refetch()} />;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="font-label text-label-sm font-semibold uppercase tracking-[0.14em] text-light-primary dark:text-dark-primary">
          Administration
        </p>
        <h1 className="mt-1 font-headline text-2xl font-semibold">Paramètres système</h1>
        <p className="mt-1 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Contrôlez les nouvelles inscriptions cabinet et les coordonnées d’assistance publiques.
        </p>
      </header>

      {user && (
        <AvatarPicker
          userId={user.id}
          userName={user.nomComplet}
        />
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          update.mutate({ cabinetRegistrationEnabled: registrationEnabled, supportEmail: supportEmail.trim() });
        }}
        className="space-y-6 rounded-xl border border-light-outline-variant bg-light-surface-container-low p-5 dark:border-dark-outline-variant dark:bg-dark-surface-container sm:p-7"
      >
        <section className="flex items-start justify-between gap-5">
          <div>
            <h2 className="font-label text-label-lg font-semibold">Inscriptions des cabinets</h2>
            <p className="mt-1 max-w-xl text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Quand cette option est désactivée, le formulaire public est remplacé par un message d’indisponibilité et l’API refuse également toute nouvelle demande.
            </p>
          </div>
          <label className="inline-flex shrink-0 items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={registrationEnabled}
              onChange={(event) => setRegistrationEnabled(event.target.checked)}
              className="h-4 w-4 accent-light-primary"
            />
            Ouvertes
          </label>
        </section>

        <label className="flex flex-col gap-1.5 border-t border-light-outline-variant pt-5 dark:border-dark-outline-variant">
          <span className="font-label text-label-md font-semibold">Adresse e-mail d’assistance</span>
          <span className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Affichée aux visiteurs lorsque les inscriptions sont suspendues.
          </span>
          <input
            type="email"
            required
            maxLength={160}
            value={supportEmail}
            onChange={(event) => setSupportEmail(event.target.value)}
            className="mt-1 w-full rounded-lg border border-light-outline-variant bg-light-surface px-3 py-2.5 text-sm dark:border-dark-outline-variant dark:bg-dark-surface"
          />
        </label>

        <div className="flex justify-end border-t border-light-outline-variant pt-5 dark:border-dark-outline-variant">
          <button
            type="submit"
            disabled={update.isPending}
            className="rounded-lg bg-light-primary px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60 dark:bg-dark-primary"
          >
            {update.isPending ? 'Enregistrement…' : 'Enregistrer les paramètres'}
          </button>
        </div>
      </form>
    </div>
  );
};
