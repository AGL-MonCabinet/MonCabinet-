import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ChevronsUpDown, LogOut, Menu, Settings, X } from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';
import { ThemeToggle } from '../ui/ThemeToggle';
import { Avatar } from '../ui/DataFeedback';
import { GlobalNavigationSearch } from './GlobalNavigationSearch';
import { NetworkStatusPill } from '../pwa/PwaStatusAndInstall';
import { NotificationBell } from './NotificationBell';

export interface ShellNavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  end?: boolean;
  section?: string;
}

export interface ShellNavGroup {
  id: string;
  label: string;
  items: ShellNavItem[];
}

interface AdminShellProps {
  brandTo: string;
  navLabel: string;
  groups: ShellNavGroup[];
  userName: string;
  userMeta: string;
  workspaceLabel: string;
  userId?: number;
  notificationsPath: string;
  settingsTo?: string;
  onLogout: () => void;
}

const STORAGE_KEY = 'moncabinet-sidebar-collapsed';

export const AdminShell: React.FC<AdminShellProps> = ({
  brandTo,
  navLabel,
  groups,
  userName,
  userMeta,
  workspaceLabel,
  userId,
  notificationsPath,
  settingsTo,
  onLogout,
}) => {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const scrollTimersRef = useRef<Map<HTMLElement, number>>(new Map());

  const handleDashboardScroll = (event: React.UIEvent<HTMLElement>) => {
    const el = event.currentTarget;
    el.classList.add('is-scrolling');
    const prev = scrollTimersRef.current.get(el);
    if (prev !== undefined) window.clearTimeout(prev);
    const next = window.setTimeout(() => {
      el.classList.remove('is-scrolling');
      scrollTimersRef.current.delete(el);
    }, 900);
    scrollTimersRef.current.set(el, next);
  };

  useEffect(() => {
    const timers = scrollTimersRef.current;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  const flatItems = groups.flatMap((group) => group.items);
  const current = flatItems.find((item) =>
    item.end ? location.pathname === item.to : location.pathname === item.to || location.pathname.startsWith(`${item.to}/`)
  );

  useEffect(() => {
    setMobileOpen(false);
    setAccountOpen(false);
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [location.pathname, location.search]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, collapsed ? '1' : '0');
    } catch {
      // ignore private mode
    }
  }, [collapsed]);

  useEffect(() => {
    if (!accountOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && target.closest('[data-sidebar-account]')) return;
      setAccountOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAccountOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [accountOpen]);

  const linkClass = (active: boolean, iconOnly: boolean) =>
    `group relative flex items-center gap-2.5 rounded-md text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 ${
      iconOnly ? 'h-8 w-8 justify-center px-0' : 'h-8 px-2.5'
    } ${
      active
        ? 'bg-sidebar-accent text-sidebar-accent-foreground'
        : 'text-sidebar-foreground/80 hover:bg-muted/80 hover:text-foreground'
    }`;

  const renderItems = (items: ShellNavItem[], iconOnly: boolean) =>
    items.map((item) => (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.end}
        title={iconOnly ? item.label : undefined}
        onClick={() => setMobileOpen(false)}
        className={({ isActive }) => linkClass(isActive, iconOnly)}
      >
        {({ isActive }) => (
          <>
            {isActive && !iconOnly && (
              <span
                className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-r-full bg-primary"
                aria-hidden="true"
              />
            )}
            <span className="shrink-0 text-current [&>svg]:h-4 [&>svg]:w-4 [&>svg]:stroke-[1.75]">
              {item.icon}
            </span>
            {!iconOnly && <span className="truncate">{item.label}</span>}
          </>
        )}
      </NavLink>
    ));

  const sidebarBody = (iconOnly: boolean) => (
    <>
      <div
        className={`flex h-14 shrink-0 items-center border-b border-sidebar-border ${
          iconOnly ? 'justify-center px-2' : 'px-4'
        }`}
      >
        <BrandLogo to={brandTo} compact={iconOnly} />
      </div>

      <nav
        aria-label={navLabel}
        onScroll={handleDashboardScroll}
        className={`dashboard-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain py-3 ${iconOnly ? 'px-2' : 'px-3'}`}
      >
        {groups.map((group, index) => (
          <section
            key={group.id}
            aria-label={group.label}
            className={index === 0 ? 'mb-5' : 'mb-5'}
          >
            {!iconOnly && (
              <p className="mb-1.5 px-2.5 text-xs font-medium text-muted-foreground">
                {group.label}
              </p>
            )}
            <div className={`flex flex-col ${iconOnly ? 'items-center gap-1' : 'gap-0.5'}`}>
              {renderItems(group.items, iconOnly)}
            </div>
          </section>
        ))}
      </nav>

      <div
        ref={accountRef}
        data-sidebar-account
        className={`relative shrink-0 border-t border-sidebar-border p-2.5 ${iconOnly ? 'flex justify-center' : ''}`}
      >
        <button
          type="button"
          onClick={() => setAccountOpen((open) => !open)}
          aria-expanded={accountOpen}
          aria-haspopup="menu"
          aria-label="Menu du compte"
          title={iconOnly ? userName : undefined}
          className={`flex items-center rounded-md transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 ${
            iconOnly ? 'h-9 w-9 justify-center' : 'w-full gap-2.5 px-2 py-1.5 text-left'
          } ${accountOpen ? 'bg-muted' : ''}`}
        >
          <Avatar id={userId} name={userName} size="sm" />
          {!iconOnly && (
            <>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-foreground">{userName}</p>
                <p className="truncate text-xs text-muted-foreground">{userMeta}</p>
              </div>
              <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            </>
          )}
        </button>

        {accountOpen && (
          <div
            role="menu"
            className={`absolute z-50 w-60 overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-float ${
              iconOnly ? 'bottom-2 left-full ml-2' : 'bottom-full left-2.5 right-2.5 mb-2 w-auto'
            }`}
          >
            <div className="border-b border-border px-3 py-2.5">
              <p className="truncate text-sm font-medium">{userName}</p>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">{userMeta}</p>
            </div>
            {settingsTo && (
              <Link
                to={settingsTo}
                role="menuitem"
                onClick={() => {
                  setAccountOpen(false);
                  setMobileOpen(false);
                }}
                className="flex items-center gap-2 px-3 py-2 text-sm transition-colors hover:bg-muted"
              >
                <Settings className="h-4 w-4 text-muted-foreground" />
                Paramètres
              </Link>
            )}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setAccountOpen(false);
                setMobileOpen(false);
                onLogout();
              }}
              className="flex w-full items-center gap-2 border-t border-border px-3 py-2 text-sm text-destructive transition-colors hover:bg-muted"
            >
              <LogOut className="h-4 w-4" />
              Déconnexion
            </button>
          </div>
        )}
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen bg-muted/40 text-foreground dark:bg-background lg:h-screen lg:overflow-hidden">
      <aside
        className={`no-print relative hidden shrink-0 flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 lg:flex lg:h-full ${
          collapsed ? 'w-[3.75rem]' : 'w-[15.5rem]'
        }`}
      >
        <button
          type="button"
          onClick={() => setCollapsed((value) => !value)}
          data-expanded={!collapsed}
          aria-pressed={!collapsed}
          aria-label={collapsed ? 'Déplier le menu' : 'Réduire le menu'}
          title={collapsed ? 'Déplier le menu' : 'Réduire le menu'}
          className="sidebar-arrow-toggle !absolute -right-3 top-7 z-30 -translate-y-1/2"
        >
          <svg
            className="sidebar-arrow-toggle__icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
          </svg>
        </button>
        {sidebarBody(collapsed)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Fermer le menu"
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[86vw] flex-col border-r border-sidebar-border bg-sidebar shadow-lg">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Fermer"
              className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarBody(false)}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:h-full lg:overflow-hidden">
        <div className="flex min-h-screen flex-1 flex-col bg-background lg:h-full lg:min-h-0 lg:overflow-hidden">
          <header className="no-print sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-background/95 px-3 backdrop-blur sm:px-5">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Ouvrir le menu"
                className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="flex min-w-0 items-center gap-1.5 text-sm lg:pl-2">
                <span className="hidden text-muted-foreground sm:inline">{workspaceLabel}</span>
                <span className="hidden text-muted-foreground/60 sm:inline">/</span>
                <span className="truncate font-medium text-foreground">
                  {current?.label || workspaceLabel}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <GlobalNavigationSearch items={flatItems} />
              <div className="hidden md:flex">
                <NetworkStatusPill />
              </div>
              {userId != null && <NotificationBell userId={userId} notificationsPath={notificationsPath} />}
              <ThemeToggle />
            </div>
          </header>

          <main
            ref={mainRef}
            onScroll={handleDashboardScroll}
            className="admin-main dashboard-scroll w-full flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain"
          >
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
};
