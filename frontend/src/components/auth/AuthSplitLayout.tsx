import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import patientPhoto from '../../assets/auth-patient-photo.png';
import cabinetPhoto from '../../assets/auth-cabinet-photo.png';

type AuthAudience = 'patient' | 'cabinet';

interface AuthSplitLayoutProps {
  audience: AuthAudience;
  children: React.ReactNode;
}

export const AuthSplitLayout: React.FC<AuthSplitLayoutProps> = ({ audience, children }) => {
  const image = audience === 'patient' ? patientPhoto : cabinetPhoto;
  const backTo = audience === 'patient' ? '/' : '/cabinets';
  const imageDescription =
    audience === 'patient'
      ? 'Photo MonCabinet d’un médecin échangeant avec une patiente'
      : 'Photo MonCabinet d’un médecin en consultation';

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-light-surface px-4 py-8 text-light-on-surface dark:bg-dark-surface dark:text-dark-on-surface sm:px-6">
      <div className="auth-page-card grid w-full max-w-6xl overflow-hidden rounded-2xl border border-light-outline-variant bg-light-surface shadow-xl dark:border-dark-outline-variant dark:bg-dark-surface-container-low lg:min-h-[680px] lg:grid-cols-[55%_45%]">
        <section className="flex min-w-0 items-center justify-center px-5 py-8 sm:px-8 lg:px-12 xl:px-16">
          <div className="w-full max-w-[680px]">
            <Link
              to={backTo}
              className="mb-8 inline-flex items-center gap-2 rounded-lg py-2 pr-3 font-label text-label-md text-light-on-surface-variant transition-colors hover:text-light-primary dark:text-dark-on-surface-variant dark:hover:text-dark-primary"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Retour
            </Link>
            {children}
          </div>
        </section>

        <aside className="hidden min-h-[680px] overflow-hidden bg-[#f7f8f4] lg:block">
          <img src={image} alt={imageDescription} className="h-full min-h-full w-full object-cover object-center" />
        </aside>
      </div>
    </main>
  );
};
