import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  CreditCard,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Repeat,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { BrandLogo } from '../ui/BrandLogo';
import { ThemeToggle } from '../ui/ThemeToggle';
import { NetworkStatusPill } from '../pwa/PwaStatusAndInstall';

const SUPER_NAV = [
  { to: '/super-admin', label: 'Dashboard', icon: <LayoutDashboard className="w-[18px] h-[18px]" />, end: true },
  { to: '/super-admin/etablissements', label: 'Établissements', icon: <Building2 className="w-[18px] h-[18px]" /> },
  { to: '/super-admin/verifications', label: 'Vérifications', icon: <ShieldCheck className="w-[18px] h-[18px]" /> },
  { to: '/super-admin/utilisateurs', label: 'Utilisateurs', icon: <Users className="w-[18px] h-[18px]" /> },
  { to: '/super-admin/abonnements', label: 'Abonnements', icon: <Repeat className="w-[18px] h-[18px]" strokeWidth={1.5} /> },
  { to: '/super-admin/paiements', label: 'Paiements', icon: <CreditCard className="w-[18px] h-[18px]" /> },
  { to: '/super-admin/statistiques', label: 'Statistiques', icon: <BarChart3 className="w-[18px] h-[18px]" /> },
  { to: '/super-admin/support', label: 'Support', icon: <LifeBuoy className="w-[18px] h-[18px]" /> },
];

export const SuperAdminLayout: React.FC = () => {
  const { user, clearSession } = useAuthStore();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    clearSession();
    navigate('/connexion');
  };

  const renderLink = (item: (typeof SUPER_NAV)[number]) => (
    <NavLink
      key={item.to}
      to={item.to}
      end={item.end}
      onClick={() => setMobileOpen(false)}
      className={({ isActive }) =>
        `flex items-center gap-3 px-3 py-2.5 rounded-lg font-label text-label-lg transition-colors duration-state-change ${
          isActive
            ? 'bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container font-semibold'
            : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high'
        }`
      }
    >
      <span className="shrink-0">{item.icon}</span>
      {!collapsed && <span className="truncate">{item.label}</span>}
    </NavLink>
  );

  return (
    <div className="min-h-screen flex bg-light-surface text-light-on-surface dark:bg-dark-surface dark:text-dark-on-surface">
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-light-surface-container-low dark:bg-dark-surface-container-low border-r border-light-outline-variant dark:border-dark-outline-variant transition-all duration-surface-enter ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant">
          <BrandLogo to="/super-admin" compact={collapsed} />
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label="Réduire le menu"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high"
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        <nav aria-label="Navigation Super Admin" className="flex-1 p-3 flex flex-col gap-1 overflow-y-auto">
          {SUPER_NAV.map(renderLink)}
        </nav>

        <div className="p-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
          {!collapsed && (
            <div className="p-3 rounded-lg bg-light-surface-container dark:bg-dark-surface-container flex flex-col gap-0.5 mb-2">
              <span className="font-label text-label-md">MonCabinet CI</span>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Super Administration
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg font-label text-label-md text-error hover:bg-light-error-container/60"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Déconnexion</span>}
          </button>
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/45" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-72 bg-light-surface-container-low dark:bg-dark-surface-container-low h-full flex flex-col border-r border-light-outline-variant dark:border-dark-outline-variant">
            <div className="h-16 px-4 flex items-center justify-between border-b border-light-outline-variant">
              <BrandLogo to="/super-admin" />
              <button type="button" onClick={() => setMobileOpen(false)} aria-label="Fermer" className="p-2">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 flex flex-col gap-1">{SUPER_NAV.map(renderLink)}</nav>
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-4 sm:px-6 bg-light-surface-container-low dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Ouvrir le menu"
              className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-label text-label-lg">Super Administration</span>
            <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm">
              Plateforme
            </span>
          </div>
          <div className="flex items-center gap-3">
            <NetworkStatusPill />
            <ThemeToggle />
            <span className="w-8 h-8 rounded-full bg-light-secondary-container text-light-on-secondary-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container flex items-center justify-center font-label text-label-md">
              SA
            </span>
            <span className="hidden sm:inline font-label text-label-md">{user?.nomComplet || 'Super Admin'}</span>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
