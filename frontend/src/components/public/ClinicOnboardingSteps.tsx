import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  CalendarCheck,
  Check,
  Clock,
  FileCheck2,
  FileText,
  ShieldCheck,
  Upload,
  UserPlus,
} from 'lucide-react';

type OnboardingStep = {
  id: string;
  number: string;
  title: string;
  description: string;
  duration: string;
};

const STEPS: OnboardingStep[] = [
  {
    id: 'depot',
    number: '01',
    title: 'Dépôt du dossier',
    description:
      'Renseignez les informations légales du cabinet et téléversez vos pièces justificatives depuis un formulaire unique.',
    duration: 'Environ 5 min',
  },
  {
    id: 'verification',
    number: '02',
    title: 'Vérification administrative',
    description:
      'Suivez l’avancement de votre dossier en temps réel depuis la page de suivi grâce à votre numéro unique.',
    duration: 'Suivi en ligne',
  },
  {
    id: 'activation',
    number: '03',
    title: 'Activation et équipe',
    description:
      'Configurez vos horaires et tarifs en FCFA, puis invitez vos praticiens, secrétaires et caissières.',
    duration: 'Prêt à consulter',
  },
];

const EASE = [0.22, 1, 0.36, 1] as const;

const DepotPreview: React.FC = () => (
  <div className="flex flex-col gap-4">
    <div className="flex items-center justify-between border-b border-light-outline-variant pb-3 dark:border-dark-outline-variant">
      <div>
        <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
          Pièces justificatives
        </p>
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Cabinet médical · Promoteur physique
        </p>
      </div>
      <span className="inline-flex items-center gap-1.5 rounded-md bg-light-primary-container px-2.5 py-1 font-mono text-[11px] font-medium text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container">
        <Upload className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
        3 / 3
      </span>
    </div>

    <div className="space-y-2.5">
      {[
        { name: 'Arrete_ouverture_cabinet.pdf', label: 'Arrêté ministériel d’ouverture', size: '1,4 Mo' },
        { name: 'Attestation_conformite.pdf', label: 'Attestation de conformité', size: '820 Ko' },
        { name: 'CNI_promoteur.pdf', label: 'Pièce d’identité du promoteur', size: '640 Ko' },
      ].map((doc) => (
        <div
          key={doc.name}
          className="flex items-center justify-between gap-3 rounded-xl border border-light-outline-variant bg-light-surface px-3.5 py-3 dark:border-dark-outline-variant dark:bg-dark-surface-container-low"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container">
              <FileText className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-light-on-surface dark:text-dark-on-surface">
                {doc.label}
              </p>
              <p className="truncate font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {doc.name} · {doc.size}
              </p>
            </div>
          </div>
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-light-primary text-white dark:bg-dark-primary dark:text-dark-on-primary">
            <Check className="h-3 w-3" strokeWidth={2.2} aria-hidden="true" />
          </span>
        </div>
      ))}
    </div>
  </div>
);

const VerificationPreview: React.FC = () => (
  <div className="flex flex-col gap-5">
    <div className="flex items-center justify-between border-b border-light-outline-variant pb-3 dark:border-dark-outline-variant">
      <div>
        <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
          Suivi du dossier
        </p>
        <p className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Réf. MC-2026-0418
        </p>
      </div>
      <span className="inline-flex items-center gap-1.5 rounded-md border border-brand-violet/25 bg-light-secondary-container px-2.5 py-1 text-[11px] font-medium text-light-on-secondary-container dark:border-brand-violet-dark/30 dark:bg-dark-secondary-container dark:text-dark-on-secondary-container">
        <span className="h-1.5 w-1.5 rounded-full bg-brand-violet dark:bg-brand-violet-dark" aria-hidden="true" />
        En vérification
      </span>
    </div>

    <ol className="space-y-4">
      {[
        { title: 'Dossier reçu', meta: 'Confirmé automatiquement', state: 'done' as const, icon: FileCheck2 },
        { title: 'Contrôle des pièces officielles', meta: 'En cours de revue administrative', state: 'active' as const, icon: ShieldCheck },
        { title: 'Validation et ouverture de l’espace', meta: 'Notification dès approbation', state: 'pending' as const, icon: CalendarCheck },
      ].map((item, idx) => {
        const Icon = item.icon;
        return (
          <li key={item.title} className="relative flex items-start gap-3.5">
            {idx < 2 && (
              <span
                aria-hidden="true"
                className={`absolute left-4 top-8 h-6 w-px ${
                  item.state === 'done'
                    ? 'bg-light-primary dark:bg-dark-primary'
                    : 'bg-light-outline-variant dark:bg-dark-outline-variant'
                }`}
              />
            )}
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
                item.state === 'done'
                  ? 'border-light-primary bg-light-primary text-white dark:border-dark-primary dark:bg-dark-primary dark:text-dark-on-primary'
                  : item.state === 'active'
                    ? 'border-light-primary bg-light-primary-container text-light-on-primary-container dark:border-dark-primary dark:bg-dark-primary-container dark:text-dark-on-primary-container'
                    : 'border-light-outline-variant bg-light-surface text-light-on-surface-variant dark:border-dark-outline-variant dark:bg-dark-surface-container-low dark:text-dark-on-surface-variant'
              }`}
            >
              <Icon className="h-4 w-4" strokeWidth={1.65} aria-hidden="true" />
            </span>
            <div className="pt-0.5">
              <p className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                {item.title}
              </p>
              <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {item.meta}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  </div>
);

const ActivationPreview: React.FC = () => (
  <div className="flex flex-col gap-4">
    <div className="flex items-center justify-between border-b border-light-outline-variant pb-3 dark:border-dark-outline-variant">
      <div>
        <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
          Équipe &amp; créneaux
        </p>
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Cabinet Médical Horizon
        </p>
      </div>
      <span className="inline-flex items-center gap-1.5 rounded-md bg-light-surface-container px-2.5 py-1 text-[11px] font-medium text-light-on-surface-variant dark:bg-dark-surface-container-high dark:text-dark-on-surface-variant">
        <UserPlus className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
        3 invitations
      </span>
    </div>

    <div className="space-y-2.5">
      {[
        { initials: 'AD', name: 'Dr Aminata Diallo', role: 'Praticien · Responsable', status: 'Actif' },
        { initials: 'SK', name: 'Sophie Kouadio', role: 'Secrétaire', status: 'Invitée' },
        { initials: 'MT', name: 'Mariam Touré', role: 'Caissière', status: 'Invitée' },
      ].map((member) => (
        <div
          key={member.initials}
          className="flex items-center justify-between gap-3 rounded-xl border border-light-outline-variant bg-light-surface px-3.5 py-2.5 dark:border-dark-outline-variant dark:bg-dark-surface-container-low"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-light-primary-container font-mono text-[11px] font-semibold text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container">
              {member.initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-light-on-surface dark:text-dark-on-surface">
                {member.name}
              </p>
              <p className="truncate text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {member.role}
              </p>
            </div>
          </div>
          <span
            className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium ${
              member.status === 'Actif'
                ? 'bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container'
                : 'bg-light-surface-container text-light-on-surface-variant dark:bg-dark-surface-container-high dark:text-dark-on-surface-variant'
            }`}
          >
            {member.status}
          </span>
        </div>
      ))}
    </div>

    <div className="flex items-center justify-between rounded-xl border border-light-outline-variant bg-light-surface-container px-3.5 py-2.5 text-xs dark:border-dark-outline-variant dark:bg-dark-surface-container-high">
      <span className="inline-flex items-center gap-2 text-light-on-surface-variant dark:text-dark-on-surface-variant">
        <Clock className="h-3.5 w-3.5 text-light-primary dark:text-dark-primary" strokeWidth={1.75} aria-hidden="true" />
        Horaires d’ouverture
      </span>
      <span className="font-mono font-medium text-light-on-surface dark:text-dark-on-surface">
        08:00 – 18:00
      </span>
    </div>
  </div>
);

export const ClinicOnboardingSteps: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (paused || reduceMotion) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % STEPS.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [paused, reduceMotion]);

  const activeStep = STEPS[activeIndex];

  return (
    <div
      className="mt-10 grid gap-6 lg:grid-cols-12 lg:items-stretch"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      {/* Left: Interactive vertical timeline */}
      <ol className="flex flex-col justify-between gap-3 lg:col-span-5">
        {STEPS.map((step, index) => {
          const isActive = index === activeIndex;
          return (
            <li key={step.id} className="flex-1">
              <button
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-current={isActive ? 'step' : undefined}
                className={`relative flex h-full w-full flex-col justify-center overflow-hidden rounded-2xl border p-5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                  isActive
                    ? 'border-light-primary/40 bg-light-surface-container-low shadow-subtle dark:border-dark-primary/50 dark:bg-dark-surface-container'
                    : 'border-light-outline-variant bg-transparent hover:bg-light-surface-container-low/70 dark:border-dark-outline-variant dark:hover:bg-dark-surface-container/50'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span
                    className={`font-mono text-xs font-medium ${
                      isActive
                        ? 'text-light-primary dark:text-dark-primary'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    {step.number}
                  </span>
                  <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {step.duration}
                  </span>
                </div>

                <h3
                  className={`mt-2 font-headline text-base font-semibold ${
                    isActive
                      ? 'text-light-on-surface dark:text-dark-on-surface'
                      : 'text-light-on-surface/80 dark:text-dark-on-surface/80'
                  }`}
                >
                  {step.title}
                </h3>

                <p className="mt-1.5 font-body text-body-sm leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {step.description}
                </p>

                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-light-outline-variant dark:bg-dark-outline-variant"
                  >
                    <motion.span
                      key={`progress-${activeIndex}-${paused}`}
                      className="block h-full origin-left bg-light-primary dark:bg-dark-primary"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: paused || reduceMotion ? 1 : 1 }}
                      transition={{
                        duration: paused || reduceMotion ? 0 : 5.5,
                        ease: 'linear',
                      }}
                    />
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>

      {/* Right: Live crossfading product preview */}
      <div className="flex flex-col rounded-2xl border border-light-outline-variant bg-light-surface-container-low p-6 shadow-card dark:border-dark-outline-variant dark:bg-dark-surface-container sm:p-8 lg:col-span-7">
        <div className="mb-5 flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="h-1.5 w-1.5 rounded-full bg-light-primary dark:bg-dark-primary" aria-hidden="true" />
            Étape {activeStep.number} · {activeStep.title}
          </span>
          <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Aperçu
          </span>
        </div>

        <div className="flex flex-1 flex-col justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeStep.id}
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -10 }}
              transition={{ duration: reduceMotion ? 0 : 0.28, ease: EASE }}
            >
              {activeIndex === 0 && <DepotPreview />}
              {activeIndex === 1 && <VerificationPreview />}
              {activeIndex === 2 && <ActivationPreview />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
