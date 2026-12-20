import React, { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  CalendarDays,
  ClipboardCheck,
  CreditCard,
  FileCheck2,
  FilePlus2,
  FolderHeart,
  HelpCircle,
  History,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  Settings,
  ShieldCheck,
  Stethoscope,
  TrendingUp,
  UserCog,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { Role } from '../../types/api';
import { BrandLogo } from '../ui/BrandLogo';
import { ThemeToggle } from '../ui/ThemeToggle';
import { Avatar } from '../ui/DataFeedback';
import { NetworkStatusPill } from '../pwa/PwaStatusAndInstall';
import { apiFetch } from '../../lib/api';
import { useNetworkStore } from '../../stores/networkStore';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  roles: Role[];
  section?: 'main' | 'admin';
}

const ALL_NAV_ITEMS: NavItem[] = [
  { to: '/pro/dashboard', label: 'Tableau de bord', icon: <LayoutDashboard className="w-[18px] h-[18px]" />, roles: ['RESPONSABLE', 'SECRETAIRE', 'CAISSIERE', 'PRATICIEN'] },
  { to: '/pro/agenda', label: 'Agenda', icon: <CalendarDays className="w-[18px] h-[18px]" />, roles: ['SECRETAIRE', 'PRATICIEN', 'RESPONSABLE'] },
  { to: '/pro/patients', label: 'Patients', icon: <Users className="w-[18px] h-[18px]" />, roles: ['SECRETAIRE', 'PRATICIEN', 'RESPONSABLE'] },
  { to: '/pro/dossiers', label: 'Dossiers médicaux', icon: <FolderHeart className="w-[18px] h-[18px]" />, roles: ['PRATICIEN'] },
  { to: '/pro/nouvelle-consultation', label: 'Nouvelle consultation', icon: <Stethoscope className="w-[18px] h-[18px]" />, roles: ['PRATICIEN'] },
  { to: '/pro/historique-consultations', label: 'Historique', icon: <History className="w-[18px] h-[18px]" />, roles: ['PRATICIEN'] },
  { to: '/pro/ordonnances', label: 'Ordonnances', icon: <FileCheck2 className="w-[18px] h-[18px]" />, roles: ['PRATICIEN'] },
  { to: '/pro/documents-medicaux', label: 'Documents médicaux', icon: <FilePlus2 className="w-[18px] h-[18px]" />, roles: ['PRATICIEN'] },
  { to: '/pro/caisse', label: 'Caisse du jour', icon: <Wallet className="w-[18px] h-[18px]" />, roles: ['CAISSIERE', 'RESPONSABLE'] },
  { to: '/pro/encaissement', label: 'Encaissement', icon: <CreditCard className="w-[18px] h-[18px]" />, roles: ['CAISSIERE', 'RESPONSABLE'] },
  { to: '/pro/journal-caisse', label: 'Journal caisse', icon: <Receipt className="w-[18px] h-[18px]" />, roles: ['CAISSIERE', 'RESPONSABLE'] },
  { to: '/pro/cloture-caisse', label: 'Clôture de caisse', icon: <Lock className="w-[18px] h-[18px]" />, roles: ['CAISSIERE', 'RESPONSABLE'] },
  { to: '/pro/facturation', label: 'Facturation', icon: <Receipt className="w-[18px] h-[18px]" />, roles: ['CAISSIERE', 'RESPONSABLE'] },
  { to: '/pro/medecins', label: 'Médecins', icon: <Stethoscope className="w-[18px] h-[18px]" />, roles: ['RESPONSABLE'], section: 'admin' },
  { to: '/pro/personnel', label: 'Personnel', icon: <UserCog className="w-[18px] h-[18px]" />, roles: ['RESPONSABLE'], section: 'admin' },
  { to: '/pro/services', label: 'Services & Tarifs', icon: <ClipboardCheck className="w-[18px] h-[18px]" />, roles: ['RESPONSABLE'], section: 'admin' },
  { to: '/pro/rapports', label: 'Rapports', icon: <TrendingUp className="w-[18px] h-[18px]" />, roles: ['RESPONSABLE', 'CAISSIERE', 'SECRETAIRE'], section: 'admin' },
  { to: '/pro/roles-permissions', label: 'Rôles & accès', icon: <ShieldCheck className="w-[18px] h-[18px]" />, roles: ['RESPONSABLE'], section: 'admin' },
  { to: '/pro/configuration', label: 'Démarrage cabinet', icon: <ClipboardCheck className="w-[18px] h-[18px]" />, roles: ['RESPONSABLE'], section: 'admin' },
  { to: '/pro/parametres', label: 'Paramètres', icon: <Settings className="w-[18px] h-[18px]" />, roles: ['RESPONSABLE', 'SECRETAIRE', 'CAISSIERE', 'PRATICIEN'], section: 'admin' },
  { to: '/pro/aide', label: 'Aide', icon: <HelpCircle className="w-[18px] h-[18px]" />, roles: ['RESPONSABLE', 'SECRETAIRE', 'CAISSIERE', 'PRATICIEN'], section: 'admin' },
];

export const ProLayout: React.FC = () => {
  const { user, refreshToken, clearSession } = useAuthStore();
  const clearAllOps = useNetworkStore((s) => s.clearAllOps);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  if (!user) return null;

  const visibleItems = ALL_NAV_ITEMS.filter((item) => item.roles.some((r) => user.roles.includes(r)));
  const mainItems = visibleItems.filter((i) => i.section !== 'admin');
  const adminItems = visibleItems.filter((i) => i.section === 'admin');
  const currentItem = visibleItems.find((i) => location.pathname.startsWith(i.to));

  const primaryRoleLabel = user.roles.includes('PRATICIEN')
    ? 'Praticien'
    : user.roles.includes('RESPONSABLE')
      ? 'Responsable'
      : user.roles.includes('CAISSIERE')
        ? 'Caissière'
        : 'Secrétaire';

  const handleLogout = async () => {
    try {
      await apiFetch('/api/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refreshToken }),
      });
    } catch {
      // ignore logout network errors
    } finally {
      clearAllOps();
      clearSession();
      navigate('/connexion');
    }
  };

  const renderNavLink = (item: NavItem) => (
    <NavLink
      key={item.to}
      to={item.to}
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
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-light-surface-container-low dark:bg-dark-surface-container-low border-r border-light-outline-variant dark:border-dark-outline-variant transition-all duration-surface-enter no-print ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant">
          <BrandLogo to="/pro/dashboard" compact={collapsed} />
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Déplier le menu' : 'Réduire le menu'}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high"
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        <nav aria-label="Navigation cabinet" className="flex-1 p-3 flex flex-col gap-1 overflow-y-auto">
          {mainItems.map(renderNavLink)}
          {adminItems.length > 0 && (
            <>
              <div className="my-2 border-t border-light-outline-variant dark:border-dark-outline-variant" />
              {adminItems.map(renderNavLink)}
            </>
          )}
        </nav>

        <div className="p-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
          {!collapsed && (
            <div className="p-3 rounded-lg bg-light-surface-container dark:bg-dark-surface-container flex flex-col gap-0.5 mb-2">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface truncate">
                {user.cabinetNom}
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {primaryRoleLabel} • {user.cabinetSlug}
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg font-label text-label-md text-error hover:bg-light-error-container/60 dark:hover:bg-dark-error-container/40 transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Déconnexion</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/45" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-light-surface-container-low dark:bg-dark-surface-container-low h-full flex flex-col border-r border-light-outline-variant dark:border-dark-outline-variant">
            <div className="h-16 px-4 flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant">
              <BrandLogo to="/pro/dashboard" />
              <button type="button" onClick={() => setMobileOpen(false)} aria-label="Fermer" className="p-2">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 flex flex-col gap-1 overflow-y-auto">
              {mainItems.map(renderNavLink)}
              {adminItems.length > 0 && (
                <>
                  <div className="my-2 border-t border-light-outline-variant dark:border-dark-outline-variant" />
                  {adminItems.map(renderNavLink)}
                </>
              )}
            </nav>
            <div className="p-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-error font-label text-label-md hover:bg-light-error-container/60"
              >
                <LogOut className="w-4 h-4" />
                <span>Déconnexion</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-4 sm:px-6 bg-light-surface-container-low dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-4 sticky top-0 z-20 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Ouvrir le menu"
              className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface truncate">
                {currentItem?.label || 'MonCabinet Pro'}
              </span>
              <span className="hidden sm:inline-flex px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm">
                {primaryRoleLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <NetworkStatusPill />
            <ThemeToggle />

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifications"
                className="relative w-9 h-9 rounded-lg flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high"
              >
                <Bell className="w-[18px] h-[18px]" />
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-brand-green" />
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-3.5 shadow-float z-30">
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-title text-title-md">Notifications du cabinet</p>
                    <button type="button" onClick={() => setNotifOpen(false)} className="text-xs text-light-secondary dark:text-dark-secondary">
                      Fermer
                    </button>
                  </div>
                  <div className="flex flex-col gap-2 text-body-sm">
                    <div className="p-2.5 rounded-lg bg-light-surface-container dark:bg-dark-surface-container-high">
                      <p className="font-medium">File d&apos;attente mise à jour</p>
                      <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Consultez l&apos;agenda pour les arrivées du jour.
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-light-surface-container dark:bg-dark-surface-container-high">
                      <p className="font-medium">Conformité Loi n° 2013-450</p>
                      <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Tous les accès aux dossiers sont journalisés.
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2.5 pl-2.5 border-l border-light-outline-variant dark:border-dark-outline-variant">
              <Avatar name={user.nomComplet} size="sm" />
              <div className="hidden md:flex flex-col">
                <span className="font-label text-label-md leading-tight">{user.nomComplet}</span>
                <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {user.roles.join(' · ')}
                </span>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
