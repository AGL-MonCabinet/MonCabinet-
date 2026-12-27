import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';
import { NetworkStatusPill } from '../pwa/PwaStatusAndInstall';
import { useAuthStore } from '../../stores/authStore';

export const PublicLayout: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuthStore();
  const { pathname } = useLocation();
  const isClinicContext =
    pathname.startsWith('/cabinets') ||
    pathname.startsWith('/inscription-cabinet') ||
    pathname === '/connexion';

  const workspaceHome = user
    ? user.roles.includes('SUPER_ADMIN')
      ? '/super-admin'
      : user.roles.includes('PATIENT')
        ? '/patient'
        : '/pro/dashboard'
    : null;

  const navCls = ({ isActive }: { isActive: boolean }) =>
    `font-label text-label-md transition-colors duration-state-change ${
      isActive
        ? 'text-light-primary dark:text-dark-primary font-semibold'
        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
    }`;

  const navigation = isClinicContext
    ? [
        { to: '/cabinets', label: 'Espace cabinet', end: true },
        { to: '/inscription-cabinet', label: 'Inscrire un cabinet' },
        { to: '/guide-utilisateur', label: 'Guide utilisateur' },
        { to: '/', label: 'Pour les patients' },
      ]
    : [
        { to: '/', label: 'Accueil', end: true },
        { to: '/reserver', label: 'Prendre rendez-vous' },
        { to: '/espace-patient-acces', label: 'Espace patient' },
        { to: '/guide-utilisateur', label: 'Guide utilisateur' },
        { to: '/cabinets', label: 'Vous êtes praticien ?' },
      ];

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface dark:bg-dark-surface dark:text-dark-on-surface">
      <header
        className={
          isClinicContext
            ? 'relative z-30 w-full border-b border-light-outline-variant bg-light-surface-container-low dark:border-dark-outline-variant dark:bg-dark-surface-container-low no-print'
            : 'absolute left-3 right-3 top-3 z-30 overflow-hidden rounded-2xl border border-light-outline-variant bg-light-surface-container-low/95 shadow-subtle backdrop-blur dark:border-dark-outline-variant dark:bg-dark-surface-container-low/95 sm:left-1/2 sm:right-auto sm:w-[calc(100%-3rem)] sm:max-w-7xl sm:-translate-x-1/2 no-print'
        }
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <BrandLogo to={isClinicContext ? '/cabinets' : '/'} />
            <nav aria-label="Navigation publique" className="hidden lg:flex items-center gap-6">
              {navigation.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className={navCls}>
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <NetworkStatusPill />
            {workspaceHome ? (
              <Link
                to={workspaceHome}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-light-secondary text-light-on-secondary dark:bg-dark-secondary dark:text-dark-on-secondary font-label text-label-lg hover:opacity-90 transition-opacity"
              >
                Mon espace
              </Link>
            ) : (
              <>
                {isClinicContext ? (
                  <>
                    <Link
                      to="/connexion"
                      className="hidden sm:inline-flex px-3.5 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
                    >
                      Connexion cabinet
                    </Link>
                    <Link
                      to="/inscription-cabinet"
                      className="raised-link-button"
                    >
                      <span className="raised-link-button__shadow" aria-hidden="true" />
                      <span className="raised-link-button__edge" aria-hidden="true" />
                      <span className="raised-link-button__front inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-light-secondary text-light-on-secondary dark:bg-dark-secondary dark:text-dark-on-secondary font-label text-label-lg">
                        Créer mon cabinet
                      </span>
                    </Link>
                  </>
                ) : (
                  <Link
                    to="/espace-patient-acces"
                    className="raised-link-button"
                  >
                    <span className="raised-link-button__shadow" aria-hidden="true" />
                    <span className="raised-link-button__edge" aria-hidden="true" />
                    <span className="raised-link-button__front inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-light-secondary text-light-on-secondary dark:bg-dark-secondary dark:text-dark-on-secondary font-label text-label-lg">
                      Mon espace patient
                    </span>
                  </Link>
                )}
              </>
            )}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Menu"
              className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="lg:hidden px-6 py-4 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex flex-col gap-3">
            {navigation.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="font-label text-label-lg py-1"
              >
                {item.label}
              </Link>
            ))}
            {!workspaceHome && (
              <Link
                to={isClinicContext ? '/connexion' : '/espace-patient-acces'}
                onClick={() => setMobileOpen(false)}
                className="font-label text-label-lg text-light-secondary dark:text-dark-secondary py-1"
              >
                {isClinicContext ? 'Connexion cabinet' : 'Mon espace patient'}
              </Link>
            )}
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-light-outline-variant bg-light-surface-container-low dark:border-dark-outline-variant dark:bg-dark-surface-container-low no-print">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-12">
          <div className="flex justify-end border-b border-light-outline-variant pb-8 dark:border-dark-outline-variant">
            <BrandLogo to={isClinicContext ? '/cabinets' : '/'} />
          </div>
          <div className="flex flex-col justify-between gap-4 pt-6 sm:flex-row sm:items-center">
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              © 2026 MonCabinet • Abidjan, Côte d&apos;Ivoire • Conformité Loi n° 2013-450
            </span>
            <div className="flex flex-wrap items-center gap-6 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isClinicContext ? (
                <>
                  <Link to="/connexion" className="hover:text-light-primary dark:hover:text-dark-primary">
                    Connexion cabinet
                  </Link>
                  <Link to="/inscription-cabinet" className="hover:text-light-primary dark:hover:text-dark-primary">
                    Inscrire un cabinet
                  </Link>
                  <Link to="/guide-utilisateur" className="hover:text-light-primary dark:hover:text-dark-primary">
                    Guide utilisateur
                  </Link>
                  <Link to="/" className="hover:text-light-primary dark:hover:text-dark-primary">
                    Pour les patients
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/espace-patient-acces" className="hover:text-light-primary dark:hover:text-dark-primary">
                    Espace patient
                  </Link>
                  <Link to="/reserver" className="hover:text-light-primary dark:hover:text-dark-primary">
                    Prendre rendez-vous
                  </Link>
                  <Link to="/guide-utilisateur" className="hover:text-light-primary dark:hover:text-dark-primary">
                    Guide utilisateur
                  </Link>
                  <Link to="/cabinets" className="hover:text-light-primary dark:hover:text-dark-primary">
                    Pour les cabinets
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
