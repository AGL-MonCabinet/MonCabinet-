import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Clock, MapPin, Phone, Stethoscope } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatFcfa } from '../../lib/format';
import { CabinetPortal } from '../../types/api';
import { Skeleton } from '../../components/ui/DataFeedback';

export const CabinetPortalPage: React.FC = () => {
  const { slug = 'horizon-abidjan' } = useParams();

  const { data: portal, isLoading } = useQuery({
    queryKey: ['public-portal', slug],
    queryFn: () => apiFetch<CabinetPortal>(`/api/public/cabinets/${slug}`),
  });

  if (isLoading || !portal) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <Skeleton className="h-40 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <section className="p-6 sm:p-8 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-6">
        <div className="space-y-2">
          <span className="px-2.5 py-0.5 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-md">
            Établissement vérifié
          </span>
          <h1 className="font-headline text-headline-lg">{portal.cabinet.nom}</h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {portal.cabinet.slogan}
          </p>
          <div className="flex flex-wrap gap-4 pt-1 text-body-sm text-light-on-surface-variant">
            <span className="flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-brand-green" /> {portal.cabinet.adresse}, {portal.cabinet.commune}
            </span>
            <span className="flex items-center gap-1.5">
              <Phone className="w-4 h-4 text-brand-green" /> {portal.cabinet.telephone}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-brand-violet" /> {portal.cabinet.horaires}
            </span>
          </div>
        </div>
        <Link
          to={`/reserver?cabinet=${portal.cabinet.slug}`}
          className="px-5 py-3 rounded-lg bg-light-primary text-white dark:bg-dark-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90"
        >
          Prendre rendez-vous
        </Link>
      </section>

      <section className="space-y-4">
        <h2 className="font-headline text-headline-md">Équipe médicale</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {portal.praticiens.map((p) => (
            <article
              key={p.id}
              className="p-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Stethoscope className="w-5 h-5 text-brand-green" />
                  <span className="font-label text-label-md text-light-secondary dark:text-dark-secondary">
                    {p.specialite}
                  </span>
                </div>
                <h3 className="font-title text-title-md">{p.nomComplet}</h3>
                {p.bio && (
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {p.bio}
                  </p>
                )}
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
                <span className="font-mono text-mono-md font-semibold">{formatFcfa(p.tarifConsultationFcfa)}</span>
                <Link
                  to={`/reserver?cabinet=${portal.cabinet.slug}&praticienId=${p.id}`}
                  className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
                >
                  Réserver →
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
