import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileText,
  HelpCircle,
  Headphones,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Cookie,
} from 'lucide-react';
import { toast } from '../../stores/toastStore';

export type PublicInfoSlug =
  | 'aide'
  | 'service-client'
  | 'mentions-legales'
  | 'confidentialite'
  | 'cgu'
  | 'cookies';

interface InfoSection {
  title: string;
  body: string[];
}

interface InfoConfig {
  badge: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  subtitle: string;
  updatedAt?: string;
  sections: InfoSection[];
}

const INFO_PAGES: Record<PublicInfoSlug, InfoConfig> = {
  aide: {
    badge: 'Centre d’aide',
    icon: HelpCircle,
    title: 'Comment pouvons-nous vous aider ?',
    subtitle: 'Retrouvez les réponses rapides pour réserver un rendez-vous, gérer votre espace patient ou inscrire un établissement.',
    sections: [
      {
        title: 'Prendre et modifier un rendez-vous',
        body: [
          'Recherchez un médecin, une spécialité ou une clinique depuis la page d’accueil, puis sélectionnez un créneau disponible.',
          'Vous recevez une confirmation immédiate ainsi qu’un rappel SMS avant votre consultation si l’option est activée.',
          'Pour reprogrammer ou annuler un rendez-vous, rendez-vous dans votre espace patient, rubrique « Mes rendez-vous ».',
        ],
      },
      {
        title: 'Accéder à mon espace patient',
        body: [
          'La connexion se fait simplement avec votre numéro de téléphone et un code de vérification unique à 6 chiffres reçu par SMS.',
          'Si vous ne recevez pas le SMS, vérifiez le format de votre numéro (+225 …) puis cliquez sur « Renvoyer le code ».',
        ],
      },
      {
        title: 'Inscrire un cabinet ou une clinique',
        body: [
          'Les responsables d’établissement peuvent déposer un dossier en ligne depuis la page « Inscrire un cabinet ».',
          'Vous pouvez suivre l’avancement de votre validation à tout moment grâce à votre numéro de dossier depuis « Suivre un dossier ».',
        ],
      },
      {
        title: 'Sécurité et confidentialité',
        body: [
          'Vos données personnelles et médicales sont traitées conformément à la Loi n° 2013-450 relative à la protection des données à caractère personnel en Côte d’Ivoire.',
          'Seul votre établissement et les praticiens autorisés ont accès à votre dossier médical.',
        ],
      },
    ],
  },
  'service-client': {
    badge: 'Service client',
    icon: Headphones,
    title: 'Contactez notre équipe',
    subtitle: 'Une question sur un rendez-vous, un dossier d’inscription ou un besoin technique ? Notre support vous répond rapidement.',
    sections: [
      {
        title: 'Support patients',
        body: [
          'Assistance pour la prise de rendez-vous, la réception du code SMS ou la gestion de votre compte patient.',
        ],
      },
      {
        title: 'Accompagnement cabinets & cliniques',
        body: [
          'Aide au dépôt de dossier, vérification cartographique, formation de votre équipe et suivi d’abonnement.',
        ],
      },
    ],
  },
  'mentions-legales': {
    badge: 'Informations légales',
    icon: FileText,
    title: 'Mentions légales',
    subtitle: 'Informations relatives à l’éditeur, à l’hébergement et à l’exploitation de la plateforme MonCabinet.',
    updatedAt: 'Dernière mise à jour : 2026',
    sections: [
      {
        title: '1. Éditeur de la plateforme',
        body: [
          'MonCabinet — Plateforme numérique de mise en relation médicale et de gestion de cabinets, cliniques et laboratoires.',
          'Siège social : Abidjan, Côte d’Ivoire.',
          'Contact : support@moncabinet.ci',
        ],
      },
      {
        title: '2. Responsabilité éditoriale',
        body: [
          'MonCabinet met à disposition un outil technique de prise de rendez-vous et de gestion. Les actes médicaux, diagnostics et tarifs affichés relèvent exclusivement de la responsabilité des établissements et praticiens référencés.',
        ],
      },
      {
        title: '3. Propriété intellectuelle',
        body: [
          'L’ensemble des éléments graphiques, logos, textes, interfaces et codes sources composant la plateforme MonCabinet sont protégés par les lois en vigueur sur la propriété intellectuelle.',
        ],
      },
      {
        title: '4. Disponibilité du service',
        body: [
          'MonCabinet s’efforce d’assurer l’accessibilité du service 24h/24 et 7j/7, sous réserve des opérations de maintenance nécessaires au bon fonctionnement de la plateforme.',
        ],
      },
    ],
  },
  confidentialite: {
    badge: 'Protection des données',
    icon: Lock,
    title: 'Politique de confidentialité',
    subtitle: 'Comment MonCabinet collecte, protège et traite vos données personnelles conformément à la Loi n° 2013-450.',
    updatedAt: 'Dernière mise à jour : 2026',
    sections: [
      {
        title: '1. Données collectées',
        body: [
          'Dans le cadre de la prise de rendez-vous : nom, prénom, numéro de téléphone, adresse e-mail, établissement choisi, motif et créneau.',
          'Dans le cadre de l’inscription d’un cabinet : coordonnées du responsable, informations administratives de l’établissement, pièces justificatives et position cartographique optionnelle.',
        ],
      },
      {
        title: '2. Finalités du traitement',
        body: [
          'Confirmation et rappel des rendez-vous par SMS, authentification sécurisée par code à usage unique, gestion du dossier patient par l’établissement concerné et instruction des dossiers cabinets.',
        ],
      },
      {
        title: '3. Sécurité et conservation',
        body: [
          'Les données sont hébergées de manière sécurisée avec contrôle d’accès strict par rôle. Elles sont conservées uniquement pour la durée nécessaire à la fourniture du service et aux obligations légales applicables.',
        ],
      },
      {
        title: '4. Vos droits',
        body: [
          'Vous disposez d’un droit d’accès, de rectification, de mise à jour et de suppression de vos données personnelles en nous contactant à support@moncabinet.ci.',
        ],
      },
    ],
  },
  cgu: {
    badge: 'Cadre contractuel',
    icon: ShieldCheck,
    title: 'Conditions générales d’utilisation',
    subtitle: 'Règles d’accès et d’utilisation des services MonCabinet pour les patients et les professionnels de santé.',
    updatedAt: 'Dernière mise à jour : 2026',
    sections: [
      {
        title: '1. Objet',
        body: [
          'Les présentes CGU encadrent l’utilisation de la plateforme MonCabinet accessible aux patients, aux visiteurs et aux établissements de santé inscrits.',
        ],
      },
      {
        title: '2. Engagements des patients',
        body: [
          'Le patient s’engage à fournir des coordonnées exactes lors de la prise de rendez-vous et à prévenir l’établissement ou annuler son créneau en cas d’empêchement.',
        ],
      },
      {
        title: '3. Engagements des établissements',
        body: [
          'Tout cabinet, clinique ou laboratoire s’engage à transmettre des documents officiels authentiques lors de son inscription et à tenir à jour ses disponibilités, tarifs et informations publiques.',
        ],
      },
      {
        title: '4. Urgences médicales',
        body: [
          'MonCabinet n’est pas un service d’urgence médicale. En cas d’urgence vitale, veuillez contacter immédiatement les services d’urgence compétents ou vous rendre dans l’établissement de santé le plus proche.',
        ],
      },
    ],
  },
  cookies: {
    badge: 'Préférences',
    icon: Cookie,
    title: 'Politique de gestion des cookies',
    subtitle: 'Transparence sur les traceurs et stockages locaux utilisés par MonCabinet.',
    updatedAt: 'Dernière mise à jour : 2026',
    sections: [
      {
        title: '1. Cookies strictement nécessaires',
        body: [
          'MonCabinet utilise le stockage local du navigateur pour maintenir votre session connectée, mémoriser votre préférence de thème (clair/sombre) et sécuriser votre navigation.',
        ],
      },
      {
        title: '2. Préférences de confort',
        body: [
          'Vos recherches récentes et vos établissements favoris sont enregistrés localement sur votre appareil afin de faciliter vos prochaines prises de rendez-vous.',
        ],
      },
      {
        title: '3. Maîtrise de vos données locales',
        body: [
          'Vous pouvez à tout moment effacer les données stockées par le site depuis les paramètres de votre navigateur.',
        ],
      },
    ],
  },
};

const QUICK_LINKS: { to: string; label: string; slug: PublicInfoSlug }[] = [
  { slug: 'aide', to: '/aide', label: 'Aide & FAQ' },
  { slug: 'service-client', to: '/service-client', label: 'Service client' },
  { slug: 'mentions-legales', to: '/mentions-legales', label: 'Mentions légales' },
  { slug: 'confidentialite', to: '/confidentialite', label: 'Confidentialité' },
  { slug: 'cgu', to: '/cgu', label: 'CGU' },
  { slug: 'cookies', to: '/cookies', label: 'Cookies' },
];

export const PublicInfoPage: React.FC<{ page: PublicInfoSlug }> = ({ page }) => {
  const config = INFO_PAGES[page];
  const Icon = config.icon;
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('Prise de rendez-vous');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error('Champs requis', 'Merci de compléter votre nom, votre e-mail et votre message.');
      return;
    }
    setSent(true);
    toast.success('Message envoyé', 'Notre service client vous répondra dans les meilleurs délais.');
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-24 sm:px-6 sm:pt-28 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-[#1B787B] hover:text-[#1B787B] dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-300 dark:hover:border-[#76dcb4] dark:hover:text-[#76dcb4]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Retour à l’accueil
        </Link>

        <nav aria-label="Pages d’information" className="flex flex-wrap gap-1.5">
          {QUICK_LINKS.map((item) => (
            <Link
              key={item.slug}
              to={item.to}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                item.slug === page
                  ? 'bg-[#1B787B] text-white dark:bg-[#76dcb4] dark:text-[#07110d]'
                  : 'border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>

      {/* Header */}
      <header className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 dark:border-zinc-800 dark:bg-[#111113]">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1B787B]/20 bg-[#1B787B]/10 px-3 py-1 text-xs font-semibold text-[#1B787B] dark:border-[#76dcb4]/25 dark:bg-[#76dcb4]/10 dark:text-[#76dcb4]">
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          {config.badge}
        </span>
        <h1 className="mt-4 font-display text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-4xl">
          {config.title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-base">
          {config.subtitle}
        </p>
        {config.updatedAt && (
          <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400">{config.updatedAt}</p>
        )}
      </header>

      {/* Contact layout for Service client */}
      {page === 'service-client' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-4 dark:border-zinc-800 dark:bg-[#111113]">
              <h2 className="font-headline text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                Coordonnées du support
              </h2>
              <div className="space-y-3 text-sm text-zinc-600 dark:text-zinc-400">
                <p className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#1B787B] dark:text-[#76dcb4]" aria-hidden="true" />
                  <span>
                    <strong className="block text-xs font-medium text-zinc-900 dark:text-zinc-100">E-mail</strong>
                    support@moncabinet.ci
                  </span>
                </p>
                <p className="flex items-start gap-2.5">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#1B787B] dark:text-[#76dcb4]" aria-hidden="true" />
                  <span>
                    <strong className="block text-xs font-medium text-zinc-900 dark:text-zinc-100">Téléphone</strong>
                    <span className="font-mono tabular-nums">+225 27 20 00 00 00</span>
                  </span>
                </p>
                <p className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#1B787B] dark:text-[#76dcb4]" aria-hidden="true" />
                  <span>
                    <strong className="block text-xs font-medium text-zinc-900 dark:text-zinc-100">Horaires</strong>
                    Lun – Sam · 08h00 – 18h00
                  </span>
                </p>
                <p className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#1B787B] dark:text-[#76dcb4]" aria-hidden="true" />
                  <span>
                    <strong className="block text-xs font-medium text-zinc-900 dark:text-zinc-100">Adresse</strong>
                    Abidjan, Côte d’Ivoire
                  </span>
                </p>
              </div>
            </div>

            {config.sections.map((section) => (
              <div
                key={section.title}
                className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-1.5 dark:border-zinc-800 dark:bg-[#111113]"
              >
                <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">{section.title}</h3>
                {section.body.map((paragraph) => (
                  <p key={paragraph} className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {paragraph}
                  </p>
                ))}
              </div>
            ))}
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 dark:border-zinc-800 dark:bg-[#111113]">
              {sent ? (
                <div className="flex flex-col items-center justify-center py-10 text-center space-y-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1B787B]/10 text-[#1B787B] dark:bg-[#76dcb4]/15 dark:text-[#76dcb4]">
                    <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <h2 className="font-headline text-xl font-semibold text-zinc-950 dark:text-zinc-50">
                    Merci, votre message est bien enregistré
                  </h2>
                  <p className="max-w-md text-sm text-zinc-600 dark:text-zinc-400">
                    Un membre de l’équipe MonCabinet reviendra vers vous à l’adresse <strong className="text-zinc-900 dark:text-zinc-100">{email}</strong>.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSent(false);
                      setName('');
                      setEmail('');
                      setMessage('');
                    }}
                    className="mt-2 rounded-full border border-zinc-200 px-4 py-2 text-xs font-medium hover:border-zinc-400 dark:border-zinc-800"
                  >
                    Envoyer un autre message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <h2 className="font-headline text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                      Envoyer un message
                    </h2>
                    <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                      Décrivez votre demande, nous vous répondons sous 24h ouvrées.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className="flex flex-col gap-1.5">
                      <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Nom complet *</span>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Awa Koné"
                        className="rounded-xl border border-zinc-200 bg-zinc-50/50 px-3.5 py-2.5 text-sm text-zinc-950 focus:border-[#1B787B] focus:outline-none focus:ring-2 focus:ring-[#1B787B]/15 dark:border-zinc-800 dark:bg-[#16181b] dark:text-zinc-100 dark:focus:border-[#76dcb4]"
                      />
                    </label>
                    <label className="flex flex-col gap-1.5">
                      <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">E-mail *</span>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="awa@exemple.ci"
                        className="rounded-xl border border-zinc-200 bg-zinc-50/50 px-3.5 py-2.5 text-sm text-zinc-950 focus:border-[#1B787B] focus:outline-none focus:ring-2 focus:ring-[#1B787B]/15 dark:border-zinc-800 dark:bg-[#16181b] dark:text-zinc-100 dark:focus:border-[#76dcb4]"
                      />
                    </label>
                  </div>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Objet</span>
                    <select
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="rounded-xl border border-zinc-200 bg-zinc-50/50 px-3.5 py-2.5 text-sm text-zinc-950 focus:border-[#1B787B] focus:outline-none dark:border-zinc-800 dark:bg-[#16181b] dark:text-zinc-100 dark:[color-scheme:dark]"
                    >
                      <option>Prise de rendez-vous</option>
                      <option>Problème de code SMS</option>
                      <option>Inscription d’un cabinet</option>
                      <option>Données personnelles</option>
                      <option>Autre demande</option>
                    </select>
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Message *</span>
                    <textarea
                      required
                      rows={5}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Expliquez-nous comment nous pouvons vous aider..."
                      className="rounded-xl border border-zinc-200 bg-zinc-50/50 px-3.5 py-2.5 text-sm text-zinc-950 focus:border-[#1B787B] focus:outline-none focus:ring-2 focus:ring-[#1B787B]/15 dark:border-zinc-800 dark:bg-[#16181b] dark:text-zinc-100 dark:focus:border-[#76dcb4]"
                    />
                  </label>

                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center rounded-xl bg-[#1B787B] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#166366] dark:bg-[#76dcb4] dark:text-[#07110d] dark:hover:bg-[#66cfa6]"
                  >
                    Envoyer ma demande
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {config.sections.map((section) => (
            <section
              key={section.title}
              className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-2.5 dark:border-zinc-800 dark:bg-[#111113]"
            >
              <h2 className="font-headline text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                {section.title}
              </h2>
              {section.body.map((paragraph) => (
                <p key={paragraph} className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
