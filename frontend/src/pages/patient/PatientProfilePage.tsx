import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch, ApiClientError } from '../../lib/api';
import { useAuthStore } from '../../stores/authStore';
import { Patient, PatientAdminDetail, Sexe, UpdateMyPatientProfileRequest } from '../../types/api';
import { Avatar, Skeleton } from '../../components/ui/DataFeedback';
import { AvatarPicker } from '../../components/ui/AvatarPicker';
import { toast } from '../../stores/toastStore';

export const PatientProfilePage: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  const { data: detail, isLoading } = useQuery({
    queryKey: ['patient-space'],
    queryFn: () => apiFetch<PatientAdminDetail>('/api/patient/mon-espace'),
  });

  const [email, setEmail] = useState('');
  const [dateNaissance, setDateNaissance] = useState('');
  const [sexe, setSexe] = useState<Sexe | ''>('');
  const [adresse, setAdresse] = useState('');
  const [assuranceNom, setAssuranceNom] = useState('');
  const [assuranceNumero, setAssuranceNumero] = useState('');

  useEffect(() => {
    if (!detail?.patient) return;
    setEmail(detail.patient.email || '');
    setDateNaissance(detail.patient.dateNaissance || '');
    setSexe(detail.patient.sexe || '');
    setAdresse(detail.patient.adresse || '');
    setAssuranceNom(detail.patient.assuranceNom || '');
    setAssuranceNumero(detail.patient.assuranceNumero || '');
  }, [detail]);

  const updateMutation = useMutation({
    mutationFn: (payload: UpdateMyPatientProfileRequest) =>
      apiFetch<Patient>('/api/patient/profil', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patient-space'] });
      toast.success('Profil mis à jour', 'Vos informations ont été enregistrées.');
    },
    onError: (err) => {
      toast.error('Mise à jour impossible', err instanceof ApiClientError ? err.message : 'Erreur serveur.');
    },
  });

  if (isLoading || !detail) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-5">
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate({
      email: email.trim() || null,
      dateNaissance: dateNaissance || null,
      sexe: sexe || null,
      adresse: adresse.trim() || null,
      assuranceNom: assuranceNom.trim() || null,
      assuranceNumero: assuranceNumero.trim() || null,
    });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar id={user?.id ?? detail.patient.id} name={detail.patient.nomComplet} size="lg" color="#18181B" />
          <div>
            <h1 className="font-headline text-xl font-semibold">{detail.patient.nomComplet}</h1>
            <p className="text-xs font-mono text-zinc-500 mt-0.5">
              {detail.patient.telephone} · {user?.cabinetNom}
            </p>
          </div>
        </div>
        <span className="text-xs text-zinc-500 border border-zinc-200 dark:border-zinc-800 rounded-md px-2.5 py-1">
          Vérifié par SMS
        </span>
      </section>

      <AvatarPicker
        userId={user?.id ?? detail.patient.id}
        userName={detail.patient.nomComplet}
      />

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-6 space-y-6"
      >
        <div>
          <h2 className="text-base font-semibold">Coordonnées &amp; Couverture santé</h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Ces informations facilitent votre accueil et le tiers-payant.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-zinc-500">Nom complet</span>
            <input
              type="text"
              disabled
              value={detail.patient.nomComplet}
              className="h-10 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-3 text-sm opacity-75"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-zinc-500">Téléphone</span>
            <input
              type="tel"
              disabled
              value={detail.patient.telephone}
              className="h-10 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-3 text-sm font-mono opacity-75"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-zinc-500">Adresse e-mail</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vous@exemple.ci"
              className="h-10 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent px-3 text-sm focus:border-[#1B787B] focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-zinc-500">Date de naissance</span>
            <input
              type="date"
              value={dateNaissance}
              onChange={(e) => setDateNaissance(e.target.value)}
              className="h-10 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent px-3 text-sm focus:border-[#1B787B] focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-zinc-500">Sexe</span>
            <select
              value={sexe}
              onChange={(e) => setSexe(e.target.value as Sexe | '')}
              className="h-10 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent px-3 text-sm dark:[color-scheme:dark]"
            >
              <option value="">Non précisé</option>
              <option value="F">Féminin</option>
              <option value="M">Masculin</option>
              <option value="AUTRE">Autre</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-zinc-500">Adresse / Commune</span>
            <input
              type="text"
              value={adresse}
              onChange={(e) => setAdresse(e.target.value)}
              placeholder="Cocody Riviera 2, Abidjan"
              className="h-10 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent px-3 text-sm focus:border-[#1B787B] focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-zinc-500">Assurance / Mutuelle</span>
            <input
              type="text"
              value={assuranceNom}
              onChange={(e) => setAssuranceNom(e.target.value)}
              placeholder="MUGEF-CI, NSIA Santé, AXA..."
              className="h-10 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent px-3 text-sm focus:border-[#1B787B] focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-zinc-500">Numéro d’assuré</span>
            <input
              type="text"
              value={assuranceNumero}
              onChange={(e) => setAssuranceNumero(e.target.value)}
              placeholder="Numéro de carte ou contrat"
              className="h-10 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent px-3 text-sm font-mono focus:border-[#1B787B] focus:outline-none"
            />
          </label>
        </div>

        <div className="flex justify-end pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <button
            type="submit"
            disabled={updateMutation.isPending}
            className="rounded-lg bg-[#1B787B] hover:bg-[#166366] disabled:opacity-55 px-5 py-2.5 text-sm font-medium text-white transition-colors"
          >
            {updateMutation.isPending ? 'Enregistrement...' : 'Enregistrer'}
          </button>
        </div>
      </form>
    </div>
  );
};
