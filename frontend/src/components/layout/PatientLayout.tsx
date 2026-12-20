import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  FileHeart,
  Heart,
  History,
  LogOut,
  CalendarDays,
  Settings,
  User,
} from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';
import { ThemeToggle } from '../ui/ThemeToggle';
import { Avatar } from '../ui/DataFeedback';
import { NetworkStatusPill } from '../pwa/PwaStatusAndInstall';
import { useAuthStore } from '../../stores/authStore';
import { usePatientStore } from '../../stores/patientStore';
import { apiFetch } from '../../lib/api';

export const PatientLayout: React.FC = () => {
  const { user, refreshToken, clearSession } = useAuthStore();
  const notifications = usePatientStore((s) => s.notifications);
  const unreadCount = notifications.filter((n) => !n.read).length;
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    setMenuOpen(false);
    try {
      await apiFetch('/api/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refreshToken }),
      });
    } catch {
      // ignore network error on logout
    }
    clearSession();
    navigate('/espace-patient-acces', { replace: true });
  };

  const navCls = (active: boolean) =>
    `px-3 py-1.5 rounded-lg text-sm transition-colors whitespace-nowrap ${
      active
        ? 'text-zinc-950 dark:text-white font-semibold bg-zinc-100 dark:bg-zinc-800/80'
        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
    }`;

  const isSpecialitesActive =
    location.pathname === '/patient/recherche' && new URLSearchParams(location.search).get('vue') === 'specialites';
  const isRechercheActive = location.pathname === '/patient/recherche' && !isSpecialitesActive;

  const avatarMenuItems = [
    { to: '/patient/profil', label: 'Mon profil', icon: User },
    { to: '/patient/rendez-vous', label: 'Mes rendez-vous', icon: CalendarDays },
    { to: '/patient/historique', label: 'Historique de mes consultations', icon: History },
    { to: '/patient/dossier-medical', label: 'Mon dossier médical', icon: FileHeart },
    { to: '/patient/favoris', label: 'Mes favoris', icon: Heart },
    { to: '/patient/notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { to: '/patient/parametres', label: 'Paramètres', icon: Settings },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-zinc-950 dark:bg-[#09090B] dark:text-zinc-50">
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#09090B]/95 backdrop-blur-sm border-b border-zinc-200 dark:border-zinc-800 no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 lg:gap-8 min-w-0">
            <BrandLogo to="/patient" />

            <nav aria-label="Navigation patient" className="hidden md:flex items-center gap-1">
              <Link to="/patient/recherche" className={navCls(isRechercheActive)}>
                Recherche
              </Link>
              <Link to="/patient/recherche?vue=specialites" className={navCls(isSpecialitesActive)}>
                Spécialités
              </Link>
              <NavLink to="/patient/rendez-vous" className={({ isActive }) => navCls(isActive)}>
                Rendez-vous
              </NavLink>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center">
              <NetworkStatusPill />
            </div>
            <ThemeToggle />

            <Link
              to="/patient/notifications"
              aria-label="Notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 hover:border-zinc-300 dark:hover:text-white dark:hover:border-zinc-700 transition-colors"
            >
              <Bell className="w-4 h-4" aria-hidden="true" />
              {unreadCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#1B787B]"
                />
              )}
            </Link>

            {user && (
              <div ref={menuRef} className="relative pl-2 border-l border-zinc-200 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  aria-label="Menu du compte patient"
                  className="flex items-center gap-2 rounded-lg p-1 sm:px-2 sm:py-1 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B787B]"
                >
                  <Avatar name={user.nomComplet} size="sm" color="#18181B" />
                  <span className="hidden sm:inline text-sm font-medium text-zinc-900 dark:text-zinc-100 max-w-[140px] truncate">
                    {user.nomComplet}
                  </span>
                  <ChevronDown
                    className={`hidden sm:block w-3.5 h-3.5 text-zinc-500 transition-transform duration-150 ${
                      menuOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    aria-label="Menu patient"
                    className="absolute right-0 mt-2 w-64 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] shadow-lg overflow-hidden z-50"
                  >
                    <div className="px-4 py-3 border-b border-zinc-100 dark:border-zinc-800">
                      <p className="text-sm font-semibold text-zinc-950 dark:text-white truncate">
                        {user.nomComplet}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                        {user.telephone || user.email}
                      </p>
                    </div>

                    <div className="py-1">
                      {avatarMenuItems.map((item) => {
                        const Icon = item.icon;
                        const active = location.pathname === item.to;
                        return (
                          <Link
                            key={item.to}
                            to={item.to}
                            role="menuitem"
                            onClick={() => setMenuOpen(false)}
                            className={`flex items-center justify-between gap-3 px-4 py-2 text-sm transition-colors ${
                              active
                                ? 'bg-zinc-100 text-zinc-950 font-medium dark:bg-zinc-800 dark:text-white'
                                : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/60'
                            }`}
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <Icon className="w-4 h-4 shrink-0 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
                              <span className="truncate">{item.label}</span>
                            </span>
                            {item.badge && item.badge > 0 ? (
                              <span className="text-xs font-mono font-medium text-[#1B787B] dark:text-[#2F8A8D]">
                                {item.badge}
                              </span>
                            ) : null}
                          </Link>
                        );
                      })}
                    </div>

                    <div className="border-t border-zinc-100 dark:border-zinc-800 py-1">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/60 transition-colors"
                      >
                        <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Déconnexion</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Mobile navigation strip */}
        <nav
          aria-label="Navigation mobile patient"
          className="md:hidden flex items-center justify-between px-4 py-2 border-t border-zinc-100 dark:border-zinc-800/80 overflow-x-auto text-xs"
        >
          <NavLink
            to="/patient"
            end
            className={({ isActive }) =>
              `px-2.5 py-1 rounded-md whitespace-nowrap ${
                isActive ? 'bg-zinc-100 text-zinc-950 font-semibold dark:bg-zinc-800 dark:text-white' : 'text-zinc-600 dark:text-zinc-400'
              }`
            }
          >
            Accueil
          </NavLink>
          <Link
            to="/patient/recherche"
            className={`px-2.5 py-1 rounded-md whitespace-nowrap ${
              isRechercheActive ? 'bg-zinc-100 text-zinc-950 font-semibold dark:bg-zinc-800 dark:text-white' : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Recherche
          </Link>
          <Link
            to="/patient/recherche?vue=specialites"
            className={`px-2.5 py-1 rounded-md whitespace-nowrap ${
              isSpecialitesActive ? 'bg-zinc-100 text-zinc-950 font-semibold dark:bg-zinc-800 dark:text-white' : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Spécialités
          </Link>
          <NavLink
            to="/patient/rendez-vous"
            className={({ isActive }) =>
              `px-2.5 py-1 rounded-md whitespace-nowrap ${
                isActive ? 'bg-zinc-100 text-zinc-950 font-semibold dark:bg-zinc-800 dark:text-white' : 'text-zinc-600 dark:text-zinc-400'
              }`
            }
          >
            Rendez-vous
          </NavLink>
        </nav>
      </header>

      <main className="flex-1 w-full">
        <Outlet />
      </main>

      <footer className="mt-16 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#09090B] no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-500 dark:text-zinc-400">
          <span>MonCabinet · Espace Patient · Protection des données (Loi n° 2013-450)</span>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/patient/recherche" className="hover:text-zinc-950 dark:hover:text-white transition-colors">
              Rechercher un médecin
            </Link>
            <Link to="/patient/rendez-vous" className="hover:text-zinc-950 dark:hover:text-white transition-colors">
              Mes rendez-vous
            </Link>
            <Link to="/patient/dossier-medical" className="hover:text-zinc-950 dark:hover:text-white transition-colors">
              Dossier médical
            </Link>
            <Link to="/patient/favoris" className="hover:text-zinc-950 dark:hover:text-white transition-colors">
              Favoris
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
