import React, { useState } from 'react';
import { Lock, Pause, Play, ShieldCheck } from 'lucide-react';
import rolePraticienImg from '../../assets/role-praticien.jpg';
import roleSecretaireImg from '../../assets/role-secretaire.jpg';
import roleCaissiereImg from '../../assets/role-caissiere.jpg';
import roleResponsableImg from '../../assets/role-responsable.jpg';

type RoleCard = {
  id: string;
  label: string;
  roleLine: string;
  description: string;
  image: string;
  imageAlt: string;
  accessLabel: string;
  hasMedicalAccess: boolean;
  modules: string[];
};

const ROLE_CARDS: RoleCard[] = [
  {
    id: 'praticien',
    label: 'Praticien',
    roleLine: 'Consultations & dossiers',
    description:
      'Suit son agenda, consulte les antécédents médicaux et génère les ordonnances PDF signées.',
    image: rolePraticienImg,
    imageAlt: 'Illustration d’un médecin consultant un dossier patient sur tablette',
    accessLabel: 'Accès dossier médical',
    hasMedicalAccess: true,
    modules: ['Agenda', 'Dossiers médicaux', 'Ordonnances'],
  },
  {
    id: 'secretaire',
    label: 'Secrétaire',
    roleLine: 'Accueil & rendez-vous',
    description:
      'Enregistre les patients, gère les créneaux par praticien, suit les arrivées et envoie les rappels SMS.',
    image: roleSecretaireImg,
    imageAlt: 'Illustration d’une secrétaire médicale accueillant un patient à la réception',
    accessLabel: 'Sans accès médical',
    hasMedicalAccess: false,
    modules: ['Agenda', 'Patients', 'Rappels SMS'],
  },
  {
    id: 'caissiere',
    label: 'Caissière',
    roleLine: 'Facturation & encaissements',
    description:
      'Encaisse en Espèces, Wave, Orange Money, MTN MoMo ou Carte et clôture la caisse du jour.',
    image: roleCaissiereImg,
    imageAlt: 'Illustration d’une caissière enregistrant un paiement mobile au comptoir',
    accessLabel: 'Sans accès médical',
    hasMedicalAccess: false,
    modules: ['Caisse', 'Journal', 'Clôture'],
  },
  {
    id: 'responsable',
    label: 'Responsable',
    roleLine: 'Pilotage & administration',
    description:
      'Configure les services, les tarifs en FCFA, les accès de l’équipe et suit l’activité du cabinet.',
    image: roleResponsableImg,
    imageAlt: 'Illustration d’un responsable de cabinet consultant ses indicateurs sur ordinateur',
    accessLabel: 'Gestion & conformité',
    hasMedicalAccess: false,
    modules: ['Tableau de bord', 'Équipe', 'Tarifs'],
  },
];

export const ClinicRoleShowcase: React.FC = () => {
  const [paused, setPaused] = useState(false);

  // Duplicate list once so the horizontal marquee loops seamlessly at -50%
  const loopCards = [...ROLE_CARDS, ...ROLE_CARDS];

  return (
    <div className="relative">
      {/* Subtle control bar */}
      <div className="mb-4 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
          aria-label={paused ? 'Reprendre le défilement' : 'Mettre le défilement en pause'}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 text-xs font-medium text-light-on-surface-variant transition-colors hover:border-light-primary/40 hover:text-light-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:border-dark-outline-variant dark:bg-dark-surface-container dark:text-dark-on-surface-variant dark:hover:text-dark-on-surface"
        >
          {paused ? (
            <>
              <Play className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>Lire</span>
            </>
          ) : (
            <>
              <Pause className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>Pause</span>
            </>
          )}
        </button>
      </div>

      {/* Smooth scrolling viewport with soft side fade */}
      <div
        className="role-marquee-viewport overflow-x-auto sm:overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]"
        aria-label="Rôles de l’équipe du cabinet"
      >
        <div className="role-marquee-track gap-5 py-1" data-paused={paused ? 'true' : 'false'}>
          {loopCards.map((card, index) => {
            const isDuplicate = index >= ROLE_CARDS.length;
            return (
              <article
                key={`${card.id}-${index}`}
                aria-hidden={isDuplicate ? 'true' : undefined}
                className="flex w-[290px] shrink-0 flex-col overflow-hidden rounded-2xl border border-light-outline-variant bg-light-surface-container-low shadow-subtle transition-colors hover:border-light-primary/35 dark:border-dark-outline-variant dark:bg-dark-surface-container sm:w-[320px]"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#F2F6F5] dark:bg-dark-surface-container-high">
                  <img
                    src={card.image}
                    alt={isDuplicate ? '' : card.imageAlt}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-headline text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
                        {card.label}
                      </h3>
                      <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {card.roleLine}
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 flex-1 font-body text-body-sm leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {card.description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {card.modules.map((mod) => (
                      <span
                        key={mod}
                        className="rounded-md bg-light-surface-container px-2 py-0.5 text-[11px] font-medium text-light-on-surface-variant dark:bg-dark-surface-container-high dark:text-dark-on-surface-variant"
                      >
                        {mod}
                      </span>
                    ))}
                  </div>

                  <div className="mt-4 flex items-center gap-1.5 border-t border-light-outline-variant pt-3 text-xs font-medium dark:border-dark-outline-variant">
                    {card.hasMedicalAccess ? (
                      <ShieldCheck
                        className="h-3.5 w-3.5 shrink-0 text-light-primary dark:text-dark-primary"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                    ) : (
                      <Lock
                        className="h-3.5 w-3.5 shrink-0 text-light-on-surface-variant dark:text-dark-on-surface-variant"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={
                        card.hasMedicalAccess
                          ? 'text-light-primary dark:text-dark-primary'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }
                    >
                      {card.accessLabel}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
};
