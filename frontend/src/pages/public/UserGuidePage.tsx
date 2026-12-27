import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  CreditCard,
  FileText,
  HeartPulse,
  LifeBuoy,
  LogIn,
  ShieldCheck,
  Stethoscope,
  UserCog,
  Users,
} from 'lucide-react';

type RoleKey = 'patient' | 'secretaire' | 'praticien' | 'caissiere' | 'responsable' | 'superadmin';

type GuideSection = {
  title: string;
  steps: string[];
  note?: string;
};

type RoleGuide = {
  key: RoleKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  audience: string;
  summary: string;
  access: string;
  sections: GuideSection[];
};

const ROLE_GUIDES: RoleGuide[] = [
  {
    key: 'patient',
    label: 'Patient',
    icon: HeartPulse,
    audience: 'Patients et proches',
    summary: 'Prendre rendez-vous, suivre ses consultations et accéder à son espace personnel.',
    access: 'Accès via /espace-patient-acces (code SMS OTP).',
    sections: [
      {
        title: 'Prendre un rendez-vous',
        steps: [
          'Ouvrez le portail du cabinet (/c/slug-du-cabinet) ou la page de réservation.',
          'Choisissez le praticien, le motif et un créneau disponible.',
          'Renseignez vos informations (nom, téléphone, etc.).',
          'Saisissez le code SMS si demandé, puis confirmez la réservation.',
        ],
      },
      {
        title: 'Consulter mes rendez-vous',
        steps: [
          'Connectez-vous à votre espace patient.',
          'Ouvrez le menu « Mes rendez-vous ».',
          'Consultez les détails : date, heure, praticien et statut.',
        ],
      },
      {
        title: 'Annuler ou reporter un rendez-vous',
        steps: [
          'Ouvrez le rendez-vous concerné.',
          'Choisissez « Annuler » ou « Reporter » (si disponible).',
          'Confirmez l’action.',
        ],
      },
      {
        title: 'Gérer mon profil et mes documents',
        steps: [
          'Ouvrez « Profil / Paramètres » pour mettre à jour vos informations.',
          'Consultez « Dossier médical » et « Documents » pour accéder aux éléments autorisés.',
        ],
        note: 'Le contenu médical affiché dépend des informations partagées par l’établissement.',
      },
    ],
  },
  {
    key: 'secretaire',
    label: 'Secrétaire',
    icon: CalendarCheck,
    audience: 'Accueil et secrétariat',
    summary: 'Gérer l’agenda, les rendez-vous et les dossiers administratifs patients.',
    access: 'Connexion via /connexion (rôle SECRETAIRE).',
    sections: [
      {
        title: 'Gérer l’agenda et les créneaux',
        steps: [
          'Ouvrez le menu « Agenda ».',
          'Sélectionnez le praticien et la date.',
          'Créez les disponibilités puis générez les créneaux.',
        ],
      },
      {
        title: 'Créer un rendez-vous',
        steps: [
          'Cliquez sur « Nouveau rendez-vous ».',
          'Sélectionnez ou créez la fiche administrative du patient.',
          'Choisissez praticien, motif et créneau, puis enregistrez.',
        ],
      },
      {
        title: 'Enregistrer l’arrivée du patient',
        steps: [
          'Ouvrez le rendez-vous du jour.',
          'Cliquez sur « Arrivé(e) ».',
          'La facture peut être générée automatiquement selon la règle métier.',
        ],
      },
      {
        title: 'Envoyer un rappel SMS',
        steps: [
          'Ouvrez le rendez-vous concerné.',
          'Cliquez sur « Rappel SMS ».',
          'Vérifiez le retour d’envoi.',
        ],
        note: 'La secrétaire gère les informations administratives ; elle n’a pas accès au contenu médical clinique.',
      },
    ],
  },
  {
    key: 'praticien',
    label: 'Praticien',
    icon: Stethoscope,
    audience: 'Médecins et praticiens',
    summary: 'Consulter le planning, mener les consultations et produire les documents médicaux.',
    access: 'Connexion via /connexion (rôle PRATICIEN).',
    sections: [
      {
        title: 'Consulter le planning',
        steps: [
          'Ouvrez « Agenda ».',
          'Filtrez par date pour voir les rendez-vous du jour.',
        ],
      },
      {
        title: 'Ouvrir le dossier patient',
        steps: [
          'Allez dans « Patients » ou « Dossiers ».',
          'Recherchez le patient puis ouvrez son dossier médical.',
        ],
      },
      {
        title: 'Enregistrer une consultation',
        steps: [
          'Ouvrez le dossier patient.',
          'Cliquez sur « Nouvelle consultation ».',
          'Saisissez les informations cliniques puis enregistrez.',
        ],
      },
      {
        title: 'Créer, signer et exporter une ordonnance',
        steps: [
          'Créez une ordonnance depuis le dossier/consultation.',
          'Ajoutez les lignes de prescription.',
          'Signez puis générez le PDF si nécessaire.',
        ],
        note: 'Les accès et modifications du dossier médical sont tracés pour la confidentialité.',
      },
    ],
  },
  {
    key: 'caissiere',
    label: 'Caissière',
    icon: CreditCard,
    audience: 'Caisse et facturation',
    summary: 'Encaisser les paiements, éditer les reçus et clôturer la caisse.',
    access: 'Connexion via /connexion (rôle CAISSIERE).',
    sections: [
      {
        title: 'Consulter les factures',
        steps: [
          'Ouvrez « Facturation ».',
          'Filtrez par statut (en attente, payée, en retard) ou par date.',
          'Ouvrez une facture pour voir le détail.',
        ],
      },
      {
        title: 'Encaisser un paiement',
        steps: [
          'Ouvrez la facture concernée.',
          'Cliquez sur « Encaisser / Paiement ».',
          'Choisissez le mode : Espèces, Orange Money, MTN MoMo, Wave ou Carte bancaire.',
          'Validez le paiement et téléchargez le reçu PDF.',
        ],
      },
      {
        title: 'Clôturer la caisse',
        steps: [
          'Ouvrez « Clôture de caisse ».',
          'Vérifiez les totaux de la journée.',
          'Confirmez la clôture.',
        ],
        note: 'Une journée clôturée ne peut plus recevoir de paiements sauf réouverture par un Responsable.',
      },
    ],
  },
  {
    key: 'responsable',
    label: 'Responsable',
    icon: UserCog,
    audience: 'Gestionnaire du cabinet',
    summary: 'Piloter le cabinet, l’équipe, les tarifs et l’abonnement.',
    access: 'Connexion via /connexion (rôle RESPONSABLE).',
    sections: [
      {
        title: 'Piloter l’activité',
        steps: [
          'Ouvrez le « Dashboard » pour consulter les indicateurs non médicaux.',
          'Suivez les rendez-vous, l’activité et la facturation.',
        ],
      },
      {
        title: 'Gérer l’équipe et les paramètres',
        steps: [
          'Gérez le personnel et les praticiens depuis les menus d’administration.',
          'Configurez les motifs, tarifs et informations du cabinet.',
          'Vérifiez les rôles et permissions.',
        ],
      },
      {
        title: 'Gérer l’abonnement',
        steps: [
          'Consultez le statut de l’abonnement (essai, actif, expiré).',
          'Lancez le renouvellement si nécessaire.',
        ],
      },
      {
        title: 'Réouvrir une caisse (exception)',
        steps: [
          'Ouvrez la clôture concernée.',
          'Cliquez sur « Réouvrir ».',
          'Saisissez le motif puis confirmez.',
        ],
        note: 'Le Responsable n’accède pas aux dossiers médicaux s’il ne cumule pas le rôle Praticien.',
      },
    ],
  },
  {
    key: 'superadmin',
    label: 'Super Admin',
    icon: ShieldCheck,
    audience: 'Équipe plateforme MonCabinet',
    summary: 'Vérifier les établissements et administrer la plateforme.',
    access: 'Connexion via /connexion (rôle SUPER_ADMIN).',
    sections: [
      {
        title: 'Vérifier un établissement',
        steps: [
          'Ouvrez « Vérifications / Établissements ».',
          'Consultez le dossier et les documents déposés.',
          'Validez, demandez un complément, rejetez ou suspendez selon le cas.',
        ],
      },
      {
        title: 'Administrer la plateforme',
        steps: [
          'Gérez les utilisateurs et les plans d’abonnement.',
          'Suivez les paiements plateforme et les statistiques.',
          'Traitez les tickets de support.',
        ],
      },
    ],
  },
];

const QUICK_LINKS = [
  { to: '/reserver', label: 'Prendre rendez-vous', icon: CalendarCheck },
  { to: '/espace-patient-acces', label: 'Espace patient', icon: HeartPulse },
  { to: '/connexion', label: 'Connexion cabinet', icon: LogIn },
  { to: '/inscription-cabinet', label: 'Inscrire un cabinet', icon: Users },
];

const TROUBLESHOOTING = [
  {
    problem: 'Impossible de se connecter',
    solution: 'Vérifiez email/mot de passe puis utilisez « Mot de passe oublié ».',
  },
  {
    problem: 'Code OTP non reçu',
    solution: 'Vérifiez le numéro, patientez quelques instants puis renvoyez le code.',
  },
  {
    problem: 'Accès non autorisé',
    solution: 'Votre rôle ne permet pas cette action. Contactez le Responsable du cabinet.',
  },
  {
    problem: 'Créneau indisponible',
    solution: 'Le créneau a été pris entre-temps. Choisissez un autre horaire.',
  },
  {
    problem: 'Paiement bloqué (journée clôturée)',
    solution: 'Demandez à un Responsable la réouverture de caisse avec motif.',
  },
  {
    problem: 'Abonnement expiré',
    solution: 'Le compte passe en lecture seule. Le Responsable doit renouveler l’abonnement.',
  },
];

export const UserGuidePage: React.FC = () => {
  const [activeRole, setActiveRole] = useState<RoleKey>('patient');
  const active = useMemo(() => ROLE_GUIDES.find((r) => r.key === activeRole) ?? ROLE_GUIDES[0], [activeRole]);
  const ActiveIcon = active.icon;

  return (
    <div className="bg-light-surface dark:bg-dark-surface">
      <section className="border-b border-light-outline-variant bg-light-surface-container-low dark:border-dark-outline-variant dark:bg-dark-surface-container-low">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-light-outline-variant bg-light-surface px-3 py-1 font-label text-label-md text-light-primary dark:border-dark-outline-variant dark:bg-dark-surface-container-high dark:text-dark-primary">
              <BookOpen className="h-4 w-4" />
              Centre d’aide MonCabinet
            </span>
            <h1 className="mt-4 font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface sm:text-display-sm">
              Guide utilisateur
            </h1>
            <p className="mt-4 max-w-2xl font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Retrouvez les étapes essentielles pour utiliser MonCabinet selon votre rôle : patient, secrétariat,
              praticien, caisse, responsable ou administration plateforme.
            </p>
          </div>

          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {QUICK_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex items-center justify-between gap-3 rounded-xl border border-light-outline-variant bg-light-surface p-4 font-label text-label-lg text-light-on-surface transition-colors hover:bg-light-surface-container dark:border-dark-outline-variant dark:bg-dark-surface dark:text-dark-on-surface dark:hover:bg-dark-surface-container-high"
                >
                  <span className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container">
                      <Icon className="h-4 w-4" />
                    </span>
                    {item.label}
                  </span>
                  <ArrowRight className="h-4 w-4 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="grid gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-low p-4 dark:border-dark-outline-variant dark:bg-dark-surface-container-low">
              <p className="px-2 pb-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Choisir un profil
              </p>
              <div className="flex flex-col gap-2">
                {ROLE_GUIDES.map((role) => {
                  const Icon = role.icon;
                  const selected = role.key === activeRole;
                  return (
                    <button
                      key={role.key}
                      type="button"
                      onClick={() => setActiveRole(role.key)}
                      className={`flex items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors ${
                        selected
                          ? 'bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container'
                          : 'text-light-on-surface hover:bg-light-surface-container dark:text-dark-on-surface dark:hover:bg-dark-surface-container'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="font-label text-label-lg">{role.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          <div className="space-y-6">
            <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-low p-6 dark:border-dark-outline-variant dark:bg-dark-surface-container-low sm:p-8">
              <div className="flex flex-wrap items-start gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container">
                  <ActiveIcon className="h-6 w-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-label text-label-md text-light-primary dark:text-dark-primary">{active.audience}</p>
                  <h2 className="mt-1 font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                    Guide {active.label}
                  </h2>
                  <p className="mt-2 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {active.summary}
                  </p>
                  <p className="mt-3 inline-flex rounded-lg bg-light-surface-container px-3 py-2 font-body text-body-sm text-light-on-surface-variant dark:bg-dark-surface-container dark:text-dark-on-surface-variant">
                    {active.access}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {active.sections.map((section) => (
                <article
                  key={section.title}
                  className="rounded-2xl border border-light-outline-variant bg-light-surface p-6 dark:border-dark-outline-variant dark:bg-dark-surface"
                >
                  <div className="flex items-center gap-2">
                    <ClipboardList className="h-4 w-4 text-light-primary dark:text-dark-primary" />
                    <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {section.title}
                    </h3>
                  </div>
                  <ol className="mt-4 space-y-3">
                    {section.steps.map((step, index) => (
                      <li key={step} className="flex gap-3 font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-light-secondary-container font-label text-[11px] text-light-on-secondary-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container">
                          {index + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                  {section.note && (
                    <p className="mt-4 rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-body text-body-sm text-light-on-surface-variant dark:border-dark-outline-variant dark:bg-dark-surface-container-low dark:text-dark-on-surface-variant">
                      {section.note}
                    </p>
                  )}
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-light-outline-variant bg-light-surface-container-low dark:border-dark-outline-variant dark:bg-dark-surface-container-low">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-light-outline-variant bg-light-surface p-6 dark:border-dark-outline-variant dark:bg-dark-surface">
            <div className="flex items-center gap-2">
              <LifeBuoy className="h-5 w-5 text-light-primary dark:text-dark-primary" />
              <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">Dépannage rapide</h2>
            </div>
            <div className="mt-4 space-y-3">
              {TROUBLESHOOTING.map((item) => (
                <div key={item.problem} className="rounded-xl bg-light-surface-container-low p-4 dark:bg-dark-surface-container-low">
                  <p className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">{item.problem}</p>
                  <p className="mt-1 font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {item.solution}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-light-outline-variant bg-light-surface p-6 dark:border-dark-outline-variant dark:bg-dark-surface">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-light-primary dark:text-dark-primary" />
              <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">Bonnes pratiques</h2>
            </div>
            <ul className="mt-4 space-y-3 font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <li className="flex gap-3"><span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />Utilisez un compte personnel par collaborateur (pas de compte partagé).</li>
              <li className="flex gap-3"><span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />Vérifiez le cabinet et le rôle actif avant toute action sensible.</li>
              <li className="flex gap-3"><span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />Les données médicales sont réservées aux praticiens habilités.</li>
              <li className="flex gap-3"><span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />En cas d’abonnement expiré, la plateforme passe en lecture seule (données conservées).</li>
              <li className="flex gap-3"><span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />Pour l’assistance, contactez le support de votre établissement ou MonCabinet.</li>
            </ul>
            <div className="mt-6 rounded-xl bg-light-primary-container/40 p-4 dark:bg-dark-primary-container/20">
              <p className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">Besoin d’aide personnalisée ?</p>
              <p className="mt-1 font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Contactez le support MonCabinet : support@moncabinet.ci
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
