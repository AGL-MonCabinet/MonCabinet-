import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import cabinetDashboardPreview from '../../assets/cabinet-dashboard-preview.png';
import coteIvoireMap from '../../assets/cote-ivoire-map.svg';
import legalStatusPhoto from '../../assets/pexels-6097756.jpg';
import officialDocumentsPhoto from '../../assets/pexels-6097797.jpg';
import confidentialityPhoto from '../../assets/pexels-4989174.jpg';
import activationPhoto from '../../assets/pexels-6303655.jpg';
import mtnMomoLogo from '../../assets/payment-mtn-momo.png';
import orangeMoneyLogo from '../../assets/payment-orange.svg';
import waveLogo from '../../assets/payment-wave.png';
import { ArrowRight, BadgeCheck, Bookmark, Check, MapPin, ShieldCheck, Smartphone, WalletCards, WifiOff } from 'lucide-react';
import { Badge } from '../../components/ui/shadcn/badge';
import FlipCard from '../../components/ui/FlipCard';
import PixelCard from '../../components/ui/PixelCard';
import StatusMark from '../../components/ui/StatusMark';
import { ContactNewsletterSection } from '../../components/public/ContactNewsletterSection';
import { ClinicRoleShowcase } from '../../components/public/ClinicRoleShowcase';
import { ClinicOnboardingSteps } from '../../components/public/ClinicOnboardingSteps';
import { FaqAccordion, type FaqItem } from '../../components/public/FaqAccordion';
import { ScrollReveal } from '../../components/ui/ScrollReveal';

const CLINIC_FAQ: FaqItem[] = [
  {
    question: 'Quels documents faut-il pour inscrire un cabinet en Côte d’Ivoire ?',
    answer:
      'Pour un praticien indépendant, la pièce d’identité du promoteur, l’arrêté ministériel d’ouverture et l’attestation de conformité ou l’accord de principe. Pour une société, ajoutez le RCCM et la DFE.',
  },
  {
    question: 'La secrétaire ou la caissière voit-elle les dossiers médicaux ?',
    answer:
      'Non. L’accès aux dossiers médicaux, diagnostics et ordonnances est réservé au seul rôle Praticien. Chaque consultation de dossier est journalisée conformément à la loi n° 2013-450.',
  },
  {
    question: 'Que se passe-t-il à la fin des 30 jours d’essai gratuit ?',
    answer:
      'Vous choisissez le règlement mensuel (30 000 FCFA/mois) ou annuel (350 000 FCFA/an). Aucune donnée n’est supprimée : sans abonnement actif, l’espace passe simplement en lecture seule.',
  },
  {
    question: 'L’application fonctionne-t-elle si la connexion internet est instable ?',
    answer:
      'MonCabinet est une application web progressive (PWA) installable sur ordinateur et tablette. Elle conserve l’interface en cache et signale immédiatement l’état du réseau.',
  },
  {
    question: 'Combien de praticiens puis-je ajouter avec un abonnement cabinet ?',
    answer:
      'La formule standard inclut jusqu’à 5 praticiens et un nombre illimité de patients, avec rappels SMS inclus.',
  },
];

type CardBackgroundProps = {
  src: string;
  objectPosition?: string;
};

const CardBackground: React.FC<CardBackgroundProps> = ({ src, objectPosition = 'center' }) => {
  const [status, setStatus] = useState<'running' | 'done' | 'failed'>('running');

  return (
    <>
      {status !== 'failed' ? (
        <img
          src={src}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition }}
          onLoad={() => setStatus('done')}
          onError={() => setStatus('failed')}
        />
      ) : null}
      {status !== 'done' ? (
        <span className="absolute inset-0 z-[1] flex items-center justify-center bg-slate-950/30">
          <StatusMark status={status} size={28} color="#f5f5f5" />
        </span>
      ) : null}
    </>
  );
};

export const LandingClinicsPage: React.FC = () => (
  <div>
    {/* Hero Cabinets */}
    <section className="relative isolate flex min-h-[500px] items-center overflow-hidden bg-slate-950 py-14 lg:min-h-[620px] lg:py-20">
      <video
        autoPlay
        muted
        loop
        playsInline
        aria-hidden="true"
        tabIndex={-1}
        poster={activationPhoto}
        preload="metadata"
        className="absolute inset-0 h-full w-full object-cover"
      >
        <source
          src="https://videos.pexels.com/video-files/5453379/5453379-hd_1920_1080_25fps.mp4"
          type="video/mp4"
        />
      </video>
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-slate-950/75 via-slate-950/60 to-slate-950/40"
      />
      <ScrollReveal className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
        <div className="flex flex-col items-center gap-6 text-center lg:col-span-6 lg:col-start-4">
          <h1 className="font-display text-display-lg-mobile text-white lg:text-display-lg">
            Gérez votre cabinet médical en toute simplicité
          </h1>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              to="/inscription-cabinet"
              className="rounded-lg bg-light-primary px-5 py-3 font-label text-label-lg text-light-on-primary hover:opacity-90 dark:bg-dark-primary dark:text-dark-on-primary"
            >
              Créer mon cabinet
            </Link>
            <Link
              to="/connexion"
              className="rounded-lg border border-white/25 bg-white/10 px-5 py-3 font-label text-label-lg text-white backdrop-blur-sm transition-colors hover:bg-white/20"
            >
              Connexion cabinet
            </Link>
          </div>
        </div>
      </ScrollReveal>
    </section>

    {/* Aperçu du tableau de bord */}
    <section
      aria-labelledby="dashboard-preview-heading"
      className="bg-light-surface py-16 dark:bg-dark-surface lg:py-24"
    >
      <ScrollReveal className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12">
        <div className="flex flex-col gap-5 lg:col-span-4">
          <span className="self-start rounded-full bg-light-primary-container px-3 py-1.5 font-label text-label-sm text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container">
            Aperçu du tableau de bord
          </span>
          <h2 id="dashboard-preview-heading" className="font-headline text-headline-lg">
            Une vision claire de votre cabinet, dès l&apos;ouverture.
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Retrouvez les rendez-vous du jour, les informations utiles sur vos patients et l&apos;évolution des
            encaissements dans un espace pensé pour votre quotidien.
          </p>
          <ul className="space-y-3 font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {[
              'Suivez les rendez-vous et la file d’attente.',
              'Consultez les indicateurs essentiels de votre activité.',
              'Visualisez le suivi des encaissements.',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container">
                  <Check className="h-3 w-3" aria-hidden="true" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <figure className="overflow-hidden rounded-2xl border border-light-outline-variant bg-light-surface-container-low shadow-card dark:border-dark-outline-variant dark:bg-dark-surface-container lg:col-span-8">
          <img
            src={cabinetDashboardPreview}
            alt="Aperçu de démonstration du tableau de bord MonCabinet pour un cabinet médical"
            className="block h-auto w-full"
          />
        </figure>
      </ScrollReveal>
    </section>

    {/* Espaces par rôle */}
    <section
      aria-labelledby="roles-heading"
      className="border-t border-light-outline-variant bg-light-surface py-16 dark:border-dark-outline-variant dark:bg-dark-surface lg:py-20"
    >
      <ScrollReveal className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col gap-8">
        <div className="max-w-2xl">
          <p className="font-label text-label-md text-light-primary dark:text-dark-primary">
            Organisation d&apos;équipe
          </p>
          <h2 id="roles-heading" className="mt-2 font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Chaque membre voit exactement ce dont il a besoin
          </h2>
          <p className="mt-2 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Les accès sont séparés entre accueil, caisse, pilotage et consultation afin de préserver le secret médical
            au quotidien.
          </p>
        </div>
        <ClinicRoleShowcase />
      </ScrollReveal>
    </section>

    {/* Paiements & compatibilité terrain */}
    <section
      aria-labelledby="payment-heading"
      className="border-t border-light-outline-variant bg-light-surface-container-low py-14 dark:border-dark-outline-variant dark:bg-dark-surface-container-low lg:py-16"
    >
      <ScrollReveal className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-5 px-4 sm:px-6 lg:grid-cols-2 lg:gap-6">
        <article className="relative flex flex-col overflow-hidden rounded-3xl border border-teal-100 bg-gradient-to-br from-white via-teal-50/60 to-white p-5 shadow-card dark:border-dark-outline-variant dark:from-dark-surface-container dark:via-dark-primary-container dark:to-dark-surface-container sm:p-7">
          <div className="flex flex-1 items-center justify-between gap-3 sm:gap-5">
            <div className="min-w-0">
              <Badge variant="success">
                <MapPin data-icon="inline-start" />
                Ancré en Côte d&apos;Ivoire
              </Badge>
              <h2 className="mt-3 font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                Pensé pour le terrain
              </h2>
              <p className="mt-2 max-w-sm font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Une gestion adaptée aux cabinets et aux moyens de paiement locaux.
              </p>
            </div>
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl border border-teal-100 bg-white/80 p-2 shadow-subtle dark:border-dark-outline-variant dark:bg-dark-surface-container sm:h-32 sm:w-32">
              <img
                src={coteIvoireMap}
                alt="Carte de la Côte d’Ivoire avec Abidjan indiqué"
                className="h-full w-full object-contain"
              />
            </div>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-2 border-t border-teal-100 pt-4 dark:border-dark-outline-variant sm:grid-cols-2">
            {[
              { icon: Smartphone, label: 'PC et tablette', detail: 'Application installable (PWA)' },
              { icon: WifiOff, label: 'État du réseau', detail: 'Détection intégrée' },
            ].map(({ icon: Icon, label, detail }) => (
              <div key={label} className="flex items-center gap-3 rounded-2xl border border-teal-100/80 bg-white/70 p-3 dark:border-dark-outline-variant dark:bg-dark-surface-container">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-800 dark:bg-dark-primary-container dark:text-dark-on-primary-container">
                  <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <div>
                  <p className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">{label}</p>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{detail}</p>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="flex flex-col rounded-3xl border border-light-outline-variant bg-light-surface p-5 shadow-card dark:border-dark-outline-variant dark:bg-dark-surface-container sm:p-7">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container">
              <WalletCards className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <h2 id="payment-heading" className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              Paiements mobiles
            </h2>
          </div>
          <div className="mt-5 grid flex-1 grid-cols-3 gap-2 sm:gap-3">
            {[
              { name: 'Wave', logo: waveLogo, imageClass: 'h-10 w-full max-w-[96px]' },
              { name: 'Orange Money', logo: orangeMoneyLogo, imageClass: 'h-12 w-12' },
              { name: 'MTN MoMo', logo: mtnMomoLogo, imageClass: 'h-12 w-12' },
            ].map(({ name, logo, imageClass }) => (
              <div
                key={name}
                className="flex min-h-24 flex-col items-center justify-center gap-3 rounded-2xl border border-light-outline-variant bg-white p-2 text-center shadow-subtle dark:border-dark-outline-variant dark:bg-dark-surface-container-high sm:p-3"
              >
                <img src={logo} alt="" aria-hidden="true" className={`${imageClass} object-contain`} />
                <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">{name}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 border-t border-light-outline-variant pt-4 font-body text-body-sm text-light-on-surface-variant dark:border-dark-outline-variant dark:text-dark-on-surface-variant">
            Espèces et carte bancaire également gérées.
          </p>
        </article>
      </ScrollReveal>
    </section>

    {/* Organisation quotidienne */}
    <section className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-y border-light-outline-variant dark:border-dark-outline-variant py-16">
      <ScrollReveal className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <h2 className="font-headline text-headline-lg">Un cadre administratif vérifié, pensé pour la Côte d&apos;Ivoire.</h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Chaque établissement inscrit sur MonCabinet fait l&apos;objet d&apos;une vérification documentaire rigoureuse
            avant son activation.
          </p>
          <div className="pt-2">
            <Link
              to="/inscription-cabinet"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90"
            >
              Déposer mon dossier d&apos;inscription
            </Link>
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {[
            {
              label: 'Statut juridique',
              title: 'Promoteur physique ou moral',
              description:
                'Pour un praticien indépendant, prévoyez la CNI. Pour une société, ajoutez le RCCM et la DFE. Le formulaire s’adapte à votre statut.',
              image: legalStatusPhoto,
              imagePosition: 'center 58%',
            },
            {
              label: 'Pièces officielles',
              title: 'Dépôt et suivi en ligne',
              description:
                'Déposez l’arrêté ministériel et l’attestation de conformité, puis suivez chaque étape du dossier en ligne jusqu’à sa validation.',
              image: officialDocumentsPhoto,
              imagePosition: 'center 48%',
            },
            {
              label: 'Confidentialité',
              title: 'Conformité Loi n° 2013-450',
              description:
                'Les données restent isolées par cabinet. Les accès aux dossiers médicaux sont journalisés afin de renforcer la confidentialité.',
              image: confidentialityPhoto,
              imagePosition: 'center 48%',
            },
            {
              label: 'Activation',
              title: 'Mise en service guidée',
              description:
                'Une fois votre dossier approuvé, configurez les horaires et les tarifs de votre établissement, puis invitez votre équipe.',
              image: activationPhoto,
              imagePosition: 'center 48%',
            },
          ].map(({ label, title, description, image, imagePosition }) => (
            <FlipCard
              key={label}
              ariaLabel={`${label} : ${title}`}
              front={
                <div className="relative flex h-full min-h-[220px] flex-col p-5 sm:p-6">
                  <CardBackground src={image} objectPosition={imagePosition} />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 z-[1] bg-gradient-to-b from-slate-950/0 via-slate-950/35 to-slate-950/90"
                  />
                  <div className="relative z-10 mt-auto pt-5">
                    <p className="font-label text-label-sm text-white/80">
                      {label}
                    </p>
                    <h3 className="mt-1 font-title text-title-md text-white">{title}</h3>
                  </div>
                </div>
              }
              back={
                <div className="relative flex h-full min-h-[220px] flex-col bg-slate-900 p-5 sm:p-6">
                  <div className="relative z-10 mt-auto pt-3">
                    <p className="font-label text-label-sm text-white/80">{label}</p>
                    <h3 className="mt-1 font-title text-title-md text-white">{title}</h3>
                    <p className="font-body text-sm leading-5 text-white/90">{description}</p>
                  </div>
                </div>
              }
            />
          ))}
        </div>
      </ScrollReveal>
    </section>

    {/* Abonnement */}
    <section
      aria-labelledby="subscription-heading"
      className="border-y border-light-outline-variant bg-light-surface-container-low py-16 dark:border-dark-outline-variant dark:bg-dark-surface-container-low lg:py-24"
    >
      <ScrollReveal className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-4 text-center">
          <Badge variant="success">
            <ShieldCheck data-icon="inline-start" />
            Deux rythmes, une même formule
          </Badge>
          <h2 id="subscription-heading" className="font-headline text-headline-lg sm:text-display-sm">
            Choisissez le rythme qui vous convient.
          </h2>
          <p className="max-w-2xl font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Le même abonnement complet, au mois ou à l&apos;année. Chaque formule comprend 30 jours d&apos;essai gratuit.
          </p>
        </div>

        <div className="mx-auto mt-10 grid max-w-5xl grid-cols-1 items-stretch gap-6 md:grid-cols-2">
          <PixelCard
            colors={['#f8fafc', '#f1f5f9', '#cbd5e1']}
            glowColor="#cbd5e1"
            shape="square"
            origin="center"
            gap={5}
            pixelSize={2}
            speed={35}
            revealDuration={600}
            spotlight={0.5}
            glow={0.5}
            opacity={0.35}
            fade={0.7}
            trigger="hover"
            radius={24}
            clickPulse
            intro
            theme="dark"
            className="pixel-card--pricing"
          >
            <article className="flex h-full min-h-[480px] w-full flex-col p-6 text-slate-100 sm:p-8">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-headline text-headline-sm text-white">Abonnement mensuel</h3>
                <Badge variant="secondary" className="border-white/15 bg-white/10 text-slate-100">
                  <Bookmark data-icon="inline-start" />
                  Flexible
                </Badge>
              </div>
              <p className="mt-2 font-body text-body-sm text-slate-300">
                Pour répartir votre budget mois après mois.
              </p>
              <div className="mt-6 flex items-baseline gap-1.5">
                <span className="font-display text-4xl font-semibold tracking-tight tabular-nums text-white">
                  30 000
                </span>
                <span className="font-label text-label-sm text-slate-300">
                  FCFA <span className="font-body">/ mois</span>
                </span>
              </div>
              <p className="mt-2 font-body text-body-sm text-slate-400">
                Facturation mensuelle après les 30 jours d&apos;essai.
              </p>

              <div className="my-6 h-px bg-white/10" />
              <p className="font-label text-label-md text-white">Inclus dans votre abonnement</p>
              <ul className="mt-4 space-y-3">
                {[
                  "Jusqu'à 5 praticiens",
                  'Patients illimités',
                  'Agenda, disponibilités et suivi des rendez-vous',
                  'Dossiers patients et historique des consultations',
                  'Facturation, caisse et suivi des paiements',
                  'Rappels SMS inclus',
                ].map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5 font-body text-body-sm text-slate-200">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-teal-300">
                      <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-8">
                <Link
                  to="/inscription-cabinet?plan=mensuel"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/10 px-5 py-3 text-center font-label text-label-lg text-white transition-colors hover:bg-white/15"
                >
                  Démarrer mes 30 jours d&apos;essai
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </article>
          </PixelCard>

          <div className="relative h-full">
            <span className="absolute -top-3 left-6 z-20 rounded-full border border-brand-violet/30 bg-brand-violet px-3 py-0.5 font-label text-xs font-medium text-white">
              Recommandé
            </span>
            <PixelCard
              colors={['#f5f3ff', '#ddd6fe', '#a78bfa']}
              glowColor="#7c63e6"
              shape="square"
              origin="center"
              gap={5}
              pixelSize={2}
              speed={35}
              revealDuration={600}
              spotlight={0.5}
              glow={0.5}
              opacity={0.35}
              fade={0.7}
              trigger="hover"
              radius={24}
              clickPulse
              intro
              theme="dark"
              className="pixel-card--pricing ring-1 ring-brand-violet/55"
            >
              <article className="flex h-full min-h-[480px] w-full flex-col p-6 text-slate-100 sm:p-8">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-headline text-headline-sm text-white">Abonnement annuel</h3>
                  <Badge variant="success" className="border-teal-400/30 bg-teal-500/20 text-teal-100 font-mono">
                    <BadgeCheck data-icon="inline-start" />
                    -2,8%
                  </Badge>
                </div>
                <p className="mt-2 font-body text-body-sm text-slate-300">
                  Pour régler votre abonnement en une fois pour l&apos;année.
                </p>
                <div className="mt-6 flex items-baseline gap-1.5">
                  <span className="font-display text-4xl font-semibold tracking-tight tabular-nums text-white">
                    350 000
                  </span>
                  <span className="font-label text-label-sm text-slate-300">
                    FCFA <span className="font-body">/ an</span>
                  </span>
                </div>
                <p className="mt-2 font-body text-body-sm text-slate-400">
                  Facturation annuelle après les 30 jours d&apos;essai.
                </p>

                <div className="my-6 h-px bg-white/10" />
                <p className="font-label text-label-md text-white">Inclus dans votre abonnement</p>
                <ul className="mt-4 space-y-3">
                  {[
                    "Jusqu'à 5 praticiens",
                    'Patients illimités',
                    'Agenda, disponibilités et suivi des rendez-vous',
                    'Dossiers patients et historique des consultations',
                    'Facturation, caisse et suivi des paiements',
                    'Rappels SMS inclus',
                  ].map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 font-body text-body-sm text-slate-200">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-violet text-white">
                        <Check className="h-3 w-3" aria-hidden="true" />
                      </span>
                      {feature}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-8">
                  <Link
                    to="/inscription-cabinet?plan=annuel"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-violet px-5 py-3 text-center font-label text-label-lg text-white transition-colors hover:bg-[#4b31bf] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                  >
                    Démarrer mes 30 jours d&apos;essai
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            </PixelCard>
          </div>
        </div>
      </ScrollReveal>
    </section>
    {/* Démarrez en 3 étapes */}
    <section
      aria-labelledby="onboarding-steps-heading"
      className="bg-light-surface py-16 dark:bg-dark-surface lg:py-20"
    >
      <ScrollReveal className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <p className="font-label text-label-md text-light-primary dark:text-dark-primary">
              Mise en service
            </p>
            <h2 id="onboarding-steps-heading" className="mt-2 font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Trois étapes pour ouvrir votre espace
            </h2>
          </div>
          <Link
            to="/suivi-dossier"
            className="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary hover:underline dark:text-dark-primary"
          >
            Suivre un dossier existant
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>

        <ClinicOnboardingSteps />
      </ScrollReveal>
    </section>

    {/* FAQ Cabinets */}
    <section
      aria-labelledby="clinic-faq-heading"
      className="border-t border-light-outline-variant bg-light-surface-container-low dark:border-dark-outline-variant dark:bg-dark-surface-container-low"
    >
      <ScrollReveal className="max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14 mx-auto">
        <div className="max-w-2xl mx-auto text-center mb-10 lg:mb-14">
          <h2
            id="clinic-faq-heading"
            className="text-2xl font-bold md:text-4xl md:leading-tight text-light-on-surface dark:text-dark-on-surface"
          >
            Vos questions, nos réponses
          </h2>
          <p className="mt-1 text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Les réponses aux questions les plus fréquentes sur MonCabinet.
          </p>
        </div>
        <FaqAccordion items={CLINIC_FAQ} />
      </ScrollReveal>
    </section>

    <ContactNewsletterSection />
  </div>
);
