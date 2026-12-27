import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Menu, X } from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';
import { NetworkStatusPill } from '../pwa/PwaStatusAndInstall';
import { useAuthStore } from '../../stores/authStore';

export const PublicLayout: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuthStore();
  const { pathname } = useLocation();
  const reduceMotion = useReducedMotion();
  const isClinicContext =
    pathname.startsWith('/cabinets') ||
    pathname.startsWith('/inscription-cabinet') ||
    pathname.startsWith('/suivi-dossier') ||
    pathname === '/connexion';

  const workspaceHome = user
    ? user.roles.includes('SUPER_ADMIN')
      ? '/super-admin'
      : user.roles.includes('PATIENT')
        ? '/patient'
        : '/pro/dashboard'
    : null;

  const navigation = isClinicContext
    ? [
        { to: '/cabinets', label: 'Espace cabinet', end: true },
        { to: '/inscription-cabinet', label: 'Inscrire un cabinet', end: false },
        { to: '/suivi-dossier', label: 'Suivre un dossier', end: false },
        { to: '/', label: 'Patients', end: true },
      ]
    : [
        { to: '/', label: 'Accueil', end: true },
        { to: '/reserver', label: 'Rendez-vous', end: false },
        { to: '/cabinets', label: 'Vous êtes praticien ?', end: false },
      ];

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface dark:bg-dark-surface dark:text-dark-on-surface">
      <header
        className={
          isClinicContext
            ? 'sticky top-0 z-30 w-full border-b border-black/[0.06] bg-white/85 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#0e1011]/85 no-print'
            : 'fixed left-3 right-3 top-3 z-30 mx-auto max-w-6xl rounded-2xl border border-black/[0.07] bg-white/80 shadow-[0_14px_40px_-20px_rgba(15,23,42,0.22)] backdrop-blur-xl transition-colors dark:border-white/[0.09] dark:bg-[#111315]/80 dark:shadow-[0_18px_48px_-20px_rgba(0,0,0,0.75)] md:rounded-full sm:left-6 sm:right-6 no-print'
        }
      >
        <div
          className={`mx-auto flex h-16 items-center justify-between gap-4 px-4 sm:px-5 ${
            isClinicContext ? 'max-w-7xl' : 'w-full'
          }`}
        >
          {/* Left: Brand Logo */}
          <div className="flex shrink-0 items-center">
            <BrandLogo to={isClinicContext ? '/cabinets' : '/'} />
          </div>

          {/* Center: React Bits PillNav Track (visible from md upward) */}
          <nav
            aria-label="Navigation publique"
            className="hidden md:flex items-center gap-0.5 rounded-full border border-black/[0.05] bg-zinc-100/80 p-1 dark:border-white/[0.06] dark:bg-white/[0.05]"
          >
            {navigation.map((item) => {
              const isActive = item.end
                ? pathname === item.to
                : pathname === item.to || pathname.startsWith(`${item.to}/`);

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={`relative whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B787B] ${
                    isActive
                      ? 'text-zinc-950 dark:text-white font-semibold'
                      : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId={isClinicContext ? 'clinic-nav-pill' : 'public-nav-pill'}
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 460, damping: 36 }
                      }
                      className="absolute inset-0 rounded-full bg-white shadow-sm ring-1 ring-black/[0.05] dark:bg-[#1e2226] dark:ring-white/[0.08]"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Right: Actions */}
          <div className="flex shrink-0 items-center gap-2">
            <NetworkStatusPill />
            {workspaceHome ? (
              <Link
                to={workspaceHome}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1B787B] px-4 py-2 text-[13px] font-semibold text-white shadow-sm transition-all hover:bg-[#166366] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B787B] focus-visible:ring-offset-2 dark:bg-[#76dcb4] dark:text-[#07110d] dark:hover:bg-[#66cfa6]"
              >
                Mon espace
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : isClinicContext ? (
              <>
                <Link
                  to="/connexion"
                  className="hidden sm:inline-flex items-center rounded-full border border-black/10 px-3.5 py-2 text-[13px] font-medium text-zinc-800 transition-colors hover:bg-zinc-100 dark:border-white/12 dark:text-zinc-200 dark:hover:bg-white/[0.06]"
                >
                  Connexion
                </Link>
                <Link
                  to="/inscription-cabinet"
                  className="group inline-flex items-center gap-1.5 rounded-full bg-light-secondary px-4 py-2 text-[13px] font-semibold text-white shadow-[0_8px_20px_-8px_rgba(91,63,217,0.65)] transition-all hover:-translate-y-px hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary focus-visible:ring-offset-2 dark:bg-dark-secondary dark:text-[#0d0a1f]"
                >
                  Créer mon cabinet
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </>
            ) : (
              <Link
                to="/espace-patient-acces"
                className="group inline-flex items-center gap-1.5 rounded-full bg-[#1B787B] px-4 py-2 text-[13px] font-semibold text-white shadow-[0_8px_22px_-8px_rgba(27,120,123,0.65)] transition-all hover:-translate-y-px hover:bg-[#166366] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B787B] focus-visible:ring-offset-2 dark:bg-[#76dcb4] dark:text-[#07110d] dark:shadow-[0_8px_24px_-10px_rgba(118,220,180,0.45)] dark:hover:bg-[#66cfa6]"
              >
                Mon espace patient
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Menu"
              aria-expanded={mobileOpen}
              className="md:hidden flex h-9 w-9 items-center justify-center rounded-full border border-black/[0.06] bg-zinc-100/80 text-zinc-700 transition-colors hover:bg-zinc-200/80 dark:border-white/[0.08] dark:bg-white/[0.06] dark:text-zinc-200 dark:hover:bg-white/[0.12]"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence initial={false}>
          {mobileOpen && (
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={reduceMotion ? undefined : { opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden md:hidden border-t border-black/[0.06] dark:border-white/[0.08]"
            >
              <div className="flex flex-col gap-1 px-4 py-3">
                {navigation.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={`rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                      pathname === item.to
                        ? 'bg-[#1B787B]/10 text-[#1B787B] dark:bg-[#76dcb4]/10 dark:text-[#76dcb4]'
                        : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
                {!workspaceHome && (
                  <Link
                    to={isClinicContext ? '/connexion' : '/espace-patient-acces'}
                    onClick={() => setMobileOpen(false)}
                    className="mt-1 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#1B787B] hover:bg-[#1B787B]/10 dark:text-[#76dcb4] dark:hover:bg-[#76dcb4]/10"
                  >
                    {isClinicContext ? 'Connexion cabinet' : 'Mon espace patient'}
                  </Link>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-light-outline-variant bg-light-surface-container-low dark:border-dark-outline-variant dark:bg-dark-surface-container-low no-print">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-14">
          <div className="grid grid-cols-2 gap-8 border-b border-light-outline-variant pb-10 dark:border-dark-outline-variant md:grid-cols-4 lg:grid-cols-12">
            {/* Brand */}
            <div className="col-span-2 space-y-3 md:col-span-4 lg:col-span-4">
              <BrandLogo to={isClinicContext ? '/cabinets' : '/'} />
              <p className="max-w-xs text-sm leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isClinicContext
                  ? 'La plateforme de gestion pensée pour les cabinets médicaux, cliniques et laboratoires en Côte d’Ivoire.'
                  : 'Trouvez un praticien de confiance, consultez ses disponibilités et réservez votre consultation en ligne.'}
              </p>
            </div>

            {/* Patients */}
            <div className="space-y-3 lg:col-span-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-variant/80 dark:text-dark-on-surface-variant">
                Patients
              </p>
              <ul className="space-y-2.5 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <li>
                  <Link to="/" className="hover:text-light-primary dark:hover:text-dark-primary transition-colors">
                    Accueil
                  </Link>
                </li>
                <li>
                  <Link to="/reserver" className="hover:text-light-primary dark:hover:text-dark-primary transition-colors">
                    Prendre rendez-vous
                  </Link>
                </li>
                <li>
                  <Link to="/espace-patient-acces" className="hover:text-light-primary dark:hover:text-dark-primary transition-colors">
                    Espace patient
                  </Link>
                </li>
              </ul>
            </div>

            {/* Professionnels */}
            <div className="space-y-3 lg:col-span-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-variant/80 dark:text-dark-on-surface-variant">
                Cabinets
              </p>
              <ul className="space-y-2.5 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <li>
                  <Link to="/cabinets" className="hover:text-light-primary dark:hover:text-dark-primary transition-colors">
                    Espace cabinet
                  </Link>
                </li>
                <li>
                  <Link to="/inscription-cabinet" className="hover:text-light-primary dark:hover:text-dark-primary transition-colors">
                    Inscrire un cabinet
                  </Link>
                </li>
                <li>
                  <Link to="/connexion" className="hover:text-light-primary dark:hover:text-dark-primary transition-colors">
                    Connexion cabinet
                  </Link>
                </li>
              </ul>
            </div>

            {/* Aide & Support */}
            <div className="space-y-3 lg:col-span-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-variant/80 dark:text-dark-on-surface-variant">
                Aide &amp; Support
              </p>
              <ul className="space-y-2.5 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <li>
                  <Link to="/aide" className="hover:text-light-primary dark:hover:text-dark-primary transition-colors">
                    Centre d&apos;aide &amp; FAQ
                  </Link>
                </li>
                <li>
                  <Link to="/service-client" className="hover:text-light-primary dark:hover:text-dark-primary transition-colors">
                    Service client
                  </Link>
                </li>
                <li>
                  <Link to="/suivi-dossier" className="hover:text-light-primary dark:hover:text-dark-primary transition-colors">
                    Suivre un dossier
                  </Link>
                </li>
              </ul>
            </div>

            {/* Légal */}
            <div className="space-y-3 lg:col-span-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-variant/80 dark:text-dark-on-surface-variant">
                Légal
              </p>
              <ul className="space-y-2.5 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <li>
                  <Link to="/mentions-legales" className="hover:text-light-primary dark:hover:text-dark-primary transition-colors">
                    Mentions légales
                  </Link>
                </li>
                <li>
                  <Link to="/confidentialite" className="hover:text-light-primary dark:hover:text-dark-primary transition-colors">
                    Confidentialité
                  </Link>
                </li>
                <li>
                  <Link to="/cgu" className="hover:text-light-primary dark:hover:text-dark-primary transition-colors">
                    CGU
                  </Link>
                </li>
                <li>
                  <Link to="/cookies" className="hover:text-light-primary dark:hover:text-dark-primary transition-colors">
                    Cookies
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 pt-6 sm:flex-row sm:items-center">
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              © 2026 MonCabinet • Abidjan, Côte d&apos;Ivoire • Conformité Loi n° 2013-450
            </span>
            <a
              href="mailto:support@moncabinet.ci"
              className="font-label text-label-md text-light-on-surface-variant hover:text-light-primary dark:text-dark-on-surface-variant dark:hover:text-dark-primary transition-colors"
            >
              support@moncabinet.ci
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
