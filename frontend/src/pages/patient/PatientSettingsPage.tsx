import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Monitor, Moon, Sun } from 'lucide-react';
import { apiFetch, ApiClientError } from '../../lib/api';
import { useAuthStore } from '../../stores/authStore';
import { usePatientStore } from '../../stores/patientStore';
import { useThemeStore } from '../../stores/themeStore';
import { PatientAdminDetail } from '../../types/api';
import { toast } from '../../stores/toastStore';

export const PatientSettingsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { refreshToken, clearSession } = useAuthStore();
  const { preference, setPreference } = useThemeStore();
  const notificationPrefs = usePatientStore((s) => s.notificationPrefs);
  const updateNotificationPrefs = usePatientStore((s) => s.updateNotificationPrefs);

  const { data: detail } = useQuery({
    queryKey: ['patient-space'],
    queryFn: () => apiFetch<PatientAdminDetail>('/api/patient/mon-espace'),
  });

  const smsMutation = useMutation({
    mutationFn: (rappelSmsActif: boolean) =>
      apiFetch('/api/patient/rappel-sms', {
        method: 'PATCH',
        body: JSON.stringify({ rappelSmsActif }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patient-space'] });
      toast.success('Préférence enregistrée', 'Vos rappels SMS ont été mis à jour.');
    },
    onError: (err) => {
      toast.error('Erreur', err instanceof ApiClientError ? err.message : 'Mise à jour impossible.');
    },
  });

  const handleLogout = async () => {
    try {
      await apiFetch('/api/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refreshToken }),
      });
    } catch {
      // ignore
    }
    clearSession();
    navigate('/espace-patient-acces', { replace: true });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="font-headline text-2xl font-semibold">Paramètres</h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Rappels SMS, notifications, apparence et confidentialité.
        </p>
      </div>

      {/* Notifications & SMS */}
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] divide-y divide-zinc-100 dark:divide-zinc-800">
        <div className="p-5">
          <h2 className="text-base font-semibold">Rappels SMS &amp; Notifications</h2>
        </div>

        <label className="p-5 flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <p className="text-sm font-medium">Rappels SMS de rendez-vous</p>
            <p className="text-xs text-zinc-500">Recevoir un SMS automatique avant chaque consultation confirmée.</p>
          </div>
          <input
            type="checkbox"
            checked={detail?.patient.rappelSmsActif ?? true}
            onChange={(e) => smsMutation.mutate(e.target.checked)}
            className="h-4 w-4 accent-[#1B787B]"
          />
        </label>

        {[
          {
            key: 'appointmentConfirmations' as const,
            label: 'Confirmations de réservation',
            desc: 'Notification immédiate lorsqu’un créneau est confirmé ou annulé.',
          },
          {
            key: 'prescriptionAlerts' as const,
            label: 'Alertes ordonnances & documents',
            desc: 'Être prévenu dès qu’une ordonnance PDF ou un résultat est disponible.',
          },
          {
            key: 'healthTips' as const,
            label: 'Conseils prévention & campagnes vaccinales',
            desc: 'Informations de santé publique adaptées à votre profil.',
          },
        ].map((item) => (
          <label key={item.key} className="p-5 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium">{item.label}</p>
              <p className="text-xs text-zinc-500">{item.desc}</p>
            </div>
            <input
              type="checkbox"
              checked={notificationPrefs[item.key]}
              onChange={(e) => {
                updateNotificationPrefs({ [item.key]: e.target.checked });
                toast.info('Préférence mise à jour');
              }}
              className="h-4 w-4 accent-[#1B787B]"
            />
          </label>
        ))}
      </section>

      {/* Appearance */}
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-4">
        <h2 className="text-base font-semibold">Apparence</h2>
        <div className="grid grid-cols-3 gap-3">
          {[
            { id: 'light' as const, label: 'Clair', icon: Sun },
            { id: 'dark' as const, label: 'Sombre', icon: Moon },
            { id: 'system' as const, label: 'Système', icon: Monitor },
          ].map((mode) => {
            const Icon = mode.icon;
            const active = preference === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setPreference(mode.id)}
                className={`flex items-center justify-center gap-2 rounded-lg border p-3 text-xs sm:text-sm font-medium transition-colors ${
                  active
                    ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                    : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{mode.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Privacy & Session */}
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-4">
        <div>
          <h2 className="text-base font-semibold">Confidentialité &amp; Sécurité</h2>
          <p className="text-xs text-zinc-500 mt-1">
            Vos données de santé sont hébergées et tracées conformément à la Loi n° 2013-450 relative à la protection des données personnelles.
          </p>
        </div>

        <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-zinc-500">Session protégée par vérification SMS</span>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg border border-zinc-200 dark:border-zinc-800 px-3.5 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:border-red-300 transition-colors"
          >
            Se déconnecter
          </button>
        </div>
      </section>
    </div>
  );
};
