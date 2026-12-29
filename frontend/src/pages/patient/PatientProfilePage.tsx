import React, { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera, Trash2 } from 'lucide-react';
import { apiFetch, ApiClientError } from '../../lib/api';
import { useAuthStore } from '../../stores/authStore';
import { normalizeAvatarKey, useAvatarStore } from '../../stores/avatarStore';
import { Patient, PatientAdminDetail, Sexe, UpdateMyPatientProfileRequest } from '../../types/api';
import { Skeleton } from '../../components/ui/DataFeedback';
import { SpotlightCard } from '../../components/patient/SpotlightCard';
import { toast } from '../../stores/toastStore';

const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

export const PatientProfilePage: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const setPhoto = useAvatarStore((s) => s.setPhoto);
  const removePhoto = useAvatarStore((s) => s.removePhoto);
  const allPhotos = useAvatarStore((s) => s.photos);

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

  const avatarUserId = user?.id ?? detail.patient.id;
  const avatarKey = normalizeAvatarKey(avatarUserId);
  const profilePhoto = allPhotos?.[avatarKey];
  const initials = detail.patient.nomComplet
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
  const hasPhoto = Boolean(profilePhoto);

  const handlePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Format non supporté', 'Sélectionnez une image JPG, PNG ou WebP.');
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      toast.error('Fichier trop volumineux', 'La photo ne doit pas dépasser 2 Mo.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhoto(avatarUserId, reader.result);
        toast.success('Photo mise à jour', 'Votre photo de profil a été enregistrée.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    removePhoto(avatarUserId);
    toast.info('Photo supprimée', 'Votre photo de profil a été retirée.');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="h-28 w-28 shrink-0 sm:h-32 sm:w-32">
            <SpotlightCard
              className="h-full w-full p-1.5"
              spotlightColor="#1B787B"
            >
              {profilePhoto ? (
                <img
                  src={profilePhoto}
                  alt={`Photo de ${detail.patient.nomComplet}`}
                  className="h-full w-full rounded-lg object-cover"
                />
              ) : (
                <div
                  role="img"
                  aria-label={`Aucune photo de ${detail.patient.nomComplet}`}
                  className="flex h-full w-full items-center justify-center rounded-lg bg-zinc-100 text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400"
                >
                  <span className="font-display text-3xl font-semibold tracking-wide text-[#1B787B] dark:text-[#76dcb4]">
                    {initials}
                  </span>
                </div>
              )}
            </SpotlightCard>
          </div>
          <div>
            <h1 className="font-headline text-xl font-semibold">{detail.patient.nomComplet}</h1>
            <p className="text-xs font-mono text-zinc-500 mt-0.5">
              {detail.patient.telephone} · {user?.cabinetNom}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePhotoChange}
                className="sr-only"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 transition-colors hover:border-[#1B787B] hover:text-[#1B787B] dark:border-zinc-800 dark:bg-[#17191c] dark:text-zinc-200 dark:hover:border-[#76dcb4] dark:hover:text-[#76dcb4]"
              >
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                {hasPhoto ? 'Changer la photo' : 'Importer une photo'}
              </button>
              {hasPhoto && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Supprimer
                </button>
              )}
            </div>
          </div>
        </div>
        <span className="text-xs text-zinc-500 border border-zinc-200 dark:border-zinc-800 rounded-md px-2.5 py-1">
          Vérifié par SMS
        </span>
      </section>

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
