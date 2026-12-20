import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, HeartPulse, ShieldCheck } from 'lucide-react';

const cardClass =
  'group flex flex-col gap-5 rounded-2xl border border-light-outline-variant bg-light-surface-container-low p-6 shadow-card transition-transform hover:-translate-y-1 dark:border-dark-outline-variant dark:bg-dark-surface-container sm:p-8';

export const RegistrationChoicePage: React.FC = () => (
  <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
    <header className="mx-auto max-w-2xl text-center">
      <span className="inline-flex items-center gap-2 rounded-full border border-light-outline-variant bg-light-surface px-3 py-1 font-label text-label-md text-light-primary dark:border-dark-outline-variant dark:bg-dark-surface-container-high dark:text-dark-primary">
        <ShieldCheck className="h-4 w-4" />
        Un accès adapté à votre parcours
      </span>
      <h1 className="mt-4 font-headline text-headline-lg">Quel espace souhaitez-vous rejoindre ?</h1>
      <p className="mt-3 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
        Les accès patient et cabinet sont séparés. Choisissez le parcours correspondant à votre besoin.
      </p>
    </header>

    <div className="grid gap-5 md:grid-cols-2">
      <article className={cardClass}>
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container">
          <HeartPulse className="h-6 w-6" />
        </div>
        <div>
          <h2 className="font-headline text-headline-sm">Je suis patient</h2>
          <p className="mt-2 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Créez votre espace patient par code SMS avant de réserver. Votre accès est rattaché à l&apos;établissement choisi.
          </p>
        </div>
        <div className="mt-auto flex flex-col gap-3">
          <Link
            to="/inscription-patient"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-light-primary px-4 py-3 font-label text-label-lg text-light-on-primary hover:opacity-90 dark:bg-dark-primary dark:text-dark-on-primary"
          >
            Créer mon espace patient <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/espace-patient-acces"
            className="text-center font-label text-label-md text-light-primary hover:underline dark:text-dark-primary"
          >
            Déjà inscrit ? Se connecter par SMS
          </Link>
        </div>
      </article>

      <article className={cardClass}>
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-light-secondary-container text-light-on-secondary-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container">
          <Building2 className="h-6 w-6" />
        </div>
        <div>
          <h2 className="font-headline text-headline-sm">Je représente un cabinet</h2>
          <p className="mt-2 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Soumettez une demande d&apos;inscription et suivez son instruction. L&apos;accès au cabinet est activé après validation.
          </p>
        </div>
        <div className="mt-auto flex flex-col gap-3">
          <Link
            to="/inscription-cabinet"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-light-primary px-4 py-3 font-label text-label-lg text-light-on-primary hover:opacity-90 dark:bg-dark-primary dark:text-dark-on-primary"
          >
            Inscrire un cabinet <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/suivi-dossier"
            className="text-center font-label text-label-md text-light-primary hover:underline dark:text-dark-primary"
          >
            Suivre une demande existante
          </Link>
        </div>
      </article>
    </div>
  </div>
);
