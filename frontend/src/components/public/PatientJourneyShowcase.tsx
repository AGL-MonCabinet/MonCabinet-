import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  CalendarCheck,
  MapPin,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import stepSearchImg from '../../assets/patient-step-search.jpg';
import stepSlotImg from '../../assets/patient-step-slot.jpg';
import stepConfirmImg from '../../assets/patient-step-confirm.jpg';

type PatientStepCard = {
  id: string;
  step: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  imageAlt: string;
  tags: string[];
  footerLabel: string;
  footerTo: string;
  footerIcon: LucideIcon;
  accent?: 'teal' | 'violet';
};

const PATIENT_STEP_CARDS: PatientStepCard[] = [
  {
    id: 'recherche',
    step: '01',
    title: 'Trouvez un établissement',
    subtitle: 'Carte & spécialités',
    description:
      'Filtrez par spécialité ou par commune à Abidjan directement depuis la carte des partenaires.',
    image: stepSearchImg,
    imageAlt:
      'Illustration d’une patiente consultant une carte d’établissements de santé sur sa tablette',
    tags: ['Carte', 'Spécialités', 'Abidjan'],
    footerLabel: 'Établissements partenaires',
    footerTo: '#etablissements-partenaires',
    footerIcon: MapPin,
  },
  {
    id: 'creneau',
    step: '02',
    title: 'Choisissez votre créneau',
    subtitle: 'Médecin & horaire',
    description:
      'Sélectionnez le médecin et l’horaire disponible qui conviennent à votre emploi du temps.',
    image: stepSlotImg,
    imageAlt:
      'Illustration d’un patient sélectionnant un créneau de rendez-vous sur un calendrier depuis son téléphone',
    tags: ['Agenda', 'Praticien', 'Disponibilités'],
    footerLabel: 'Réservation en ligne',
    footerTo: '/reserver',
    footerIcon: CalendarCheck,
    accent: 'violet',
  },
  {
    id: 'confirmation',
    step: '03',
    title: 'Recevez votre confirmation',
    subtitle: 'SMS & ordonnances',
    description:
      'Votre rendez-vous est confirmé par SMS et vos ordonnances restent accessibles dans votre espace.',
    image: stepConfirmImg,
    imageAlt:
      'Illustration d’une patiente arrivant au cabinet avec sa confirmation de rendez-vous sur son smartphone',
    tags: ['SMS', 'Rappels', 'Ordonnances PDF'],
    footerLabel: 'Espace patient sécurisé',
    footerTo: '/espace-patient-acces',
    footerIcon: ShieldCheck,
    accent: 'teal',
  },
];

const FooterLink: React.FC<{ card: PatientStepCard }> = ({ card }) => {
  const FooterIcon = card.footerIcon;
  const accentTextClass =
    card.accent === 'teal'
      ? 'text-light-primary dark:text-dark-primary'
      : card.accent === 'violet'
        ? 'text-light-secondary dark:text-dark-secondary'
        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant';

  const linkClassName =
    'mt-4 flex items-center justify-between gap-2 rounded-sm border-t border-light-outline-variant pt-3 text-xs font-medium transition-colors hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 dark:border-dark-outline-variant dark:focus-visible:ring-dark-primary';

  const inner = (
    <>
      <span className={`inline-flex items-center gap-1.5 ${accentTextClass}`}>
        <FooterIcon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
        {card.footerLabel}
      </span>
      <ArrowUpRight
        className="h-3.5 w-3.5 shrink-0 text-light-on-surface-variant transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 dark:text-dark-on-surface-variant"
        strokeWidth={1.75}
        aria-hidden="true"
      />
    </>
  );

  if (card.footerTo.startsWith('#')) {
    return (
      <a href={card.footerTo} className={linkClassName}>
        {inner}
      </a>
    );
  }

  return (
    <Link to={card.footerTo} className={linkClassName}>
      {inner}
    </Link>
  );
};

export const PatientJourneyShowcase: React.FC = () => (
  <ol
    className="grid grid-cols-1 gap-6 md:grid-cols-3"
    aria-label="Étapes du parcours patient"
  >
    {PATIENT_STEP_CARDS.map((card) => {
      const hoverBorderClass =
        card.accent === 'violet'
          ? 'hover:border-light-secondary/45 dark:hover:border-dark-secondary/50'
          : 'hover:border-light-primary/40 dark:hover:border-dark-primary/45';

      const stampClass =
        card.accent === 'violet'
          ? 'border-light-secondary/25 bg-white/95 text-light-secondary'
          : card.accent === 'teal'
            ? 'border-light-primary/25 bg-white/95 text-light-primary'
            : 'border-[#DCECEB] bg-white/95 text-[#17231F]';

      return (
        <li key={card.id} className="flex">
          <article
            className={`group flex w-full flex-col overflow-hidden rounded-2xl border border-light-outline-variant bg-light-surface-container-low shadow-subtle transition-colors dark:border-dark-outline-variant dark:bg-dark-surface-container ${hoverBorderClass}`}
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F4F7F6] dark:bg-dark-surface-container-high">
              <img
                src={card.image}
                alt={card.imageAlt}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover object-center"
              />
              <span
                className={`absolute left-3 top-3 inline-flex h-7 items-center rounded-md border px-2.5 font-mono text-xs font-medium tabular-nums shadow-subtle ${stampClass}`}
              >
                {card.step}
              </span>
            </div>

            <div className="flex flex-1 flex-col p-5">
              <div>
                <h3 className="font-headline text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {card.title}
                </h3>
                <p className="mt-0.5 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {card.subtitle}
                </p>
              </div>

              <p className="mt-3 flex-1 font-body text-body-sm leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {card.description}
              </p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {card.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md bg-light-surface-container px-2 py-0.5 text-[11px] font-medium text-light-on-surface-variant dark:bg-dark-surface-container-high dark:text-dark-on-surface-variant"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <FooterLink card={card} />
            </div>
          </article>
        </li>
      );
    })}
  </ol>
);
