import React from 'react';
import { useNavigate } from 'react-router-dom';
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
  Receipt,
  Settings,
  ShieldCheck,
  Stethoscope,
  TrendingUp,
  UserCog,
  Users,
  Wallet,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { Role } from '../../types/api';
import { apiFetch } from '../../lib/api';
import { useNetworkStore } from '../../stores/networkStore';
import { AdminShell, ShellNavItem } from './AdminShell';

interface NavItem extends ShellNavItem {
  roles: Role[];
}

const ALL_NAV_ITEMS: NavItem[] = [
  { to: '/pro/dashboard', label: 'Tableau de bord', icon: <LayoutDashboard />, roles: ['RESPONSABLE', 'SECRETAIRE', 'CAISSIERE', 'PRATICIEN'], section: 'work' },
  { to: '/pro/agenda', label: 'Agenda', icon: <CalendarDays />, roles: ['SECRETAIRE', 'PRATICIEN', 'RESPONSABLE'], section: 'work' },
  { to: '/pro/patients', label: 'Patients', icon: <Users />, roles: ['SECRETAIRE', 'PRATICIEN', 'RESPONSABLE'], section: 'work' },
  { to: '/pro/dossiers', label: 'Dossiers médicaux', icon: <FolderHeart />, roles: ['PRATICIEN'], section: 'care' },
  { to: '/pro/nouvelle-consultation', label: 'Nouvelle consultation', icon: <Stethoscope />, roles: ['PRATICIEN'], section: 'care' },
  { to: '/pro/historique-consultations', label: 'Historique', icon: <History />, roles: ['PRATICIEN'], section: 'care' },
  { to: '/pro/ordonnances', label: 'Ordonnances', icon: <FileCheck2 />, roles: ['PRATICIEN'], section: 'care' },
  { to: '/pro/documents-medicaux', label: 'Documents médicaux', icon: <FilePlus2 />, roles: ['PRATICIEN'], section: 'care' },
  { to: '/pro/caisse', label: 'Caisse du jour', icon: <Wallet />, roles: ['CAISSIERE', 'RESPONSABLE'], section: 'cash' },
  { to: '/pro/encaissement', label: 'Encaissement', icon: <CreditCard />, roles: ['CAISSIERE', 'RESPONSABLE'], section: 'cash' },
  { to: '/pro/journal-caisse', label: 'Journal caisse', icon: <Receipt />, roles: ['CAISSIERE', 'RESPONSABLE'], section: 'cash' },
  { to: '/pro/cloture-caisse', label: 'Clôture de caisse', icon: <Lock />, roles: ['CAISSIERE', 'RESPONSABLE'], section: 'cash' },
  { to: '/pro/facturation', label: 'Facturation', icon: <Receipt />, roles: ['CAISSIERE', 'RESPONSABLE'], section: 'cash' },
  { to: '/pro/medecins', label: 'Médecins', icon: <Stethoscope />, roles: ['RESPONSABLE'], section: 'admin' },
  { to: '/pro/personnel', label: 'Personnel', icon: <UserCog />, roles: ['RESPONSABLE'], section: 'admin' },
  { to: '/pro/services', label: 'Services & tarifs', icon: <ClipboardCheck />, roles: ['RESPONSABLE'], section: 'admin' },
  { to: '/pro/rapports', label: 'Rapports', icon: <TrendingUp />, roles: ['RESPONSABLE', 'CAISSIERE', 'SECRETAIRE'], section: 'admin' },
  { to: '/pro/roles-permissions', label: 'Rôles & accès', icon: <ShieldCheck />, roles: ['RESPONSABLE'], section: 'admin' },
  { to: '/pro/configuration', label: 'Démarrage cabinet', icon: <ClipboardCheck />, roles: ['RESPONSABLE'], section: 'admin' },
  { to: '/pro/parametres', label: 'Paramètres', icon: <Settings />, roles: ['RESPONSABLE', 'SECRETAIRE', 'CAISSIERE', 'PRATICIEN'], section: 'admin' },
  { to: '/pro/notifications', label: 'Notifications', icon: <Bell />, roles: ['RESPONSABLE', 'SECRETAIRE', 'CAISSIERE', 'PRATICIEN'], section: 'admin' },
  { to: '/pro/aide', label: 'Aide', icon: <HelpCircle />, roles: ['RESPONSABLE', 'SECRETAIRE', 'CAISSIERE', 'PRATICIEN'], section: 'admin' },
];

const GROUP_LABELS: Record<string, string> = {
  work: 'Cabinet',
  care: 'Soins',
  cash: 'Caisse',
  admin: 'Administration',
};

export const ProLayout: React.FC = () => {
  const { user, refreshToken, clearSession } = useAuthStore();
  const clearAllOps = useNetworkStore((s) => s.clearAllOps);
  const navigate = useNavigate();

  if (!user) return null;

  const isSoloPractitioner = user.roles.includes('PRATICIEN') && user.roles.includes('RESPONSABLE');
  const SOLO_PATHS = new Set([
    '/pro/dashboard',
    '/pro/agenda',
    '/pro/patients',
    '/pro/dossiers',
    '/pro/nouvelle-consultation',
    '/pro/ordonnances',
    '/pro/caisse',
    '/pro/encaissement',
    '/pro/parametres',
    '/pro/notifications',
    '/pro/aide',
  ]);

  const visible = isSoloPractitioner
    ? ALL_NAV_ITEMS.filter((item) => SOLO_PATHS.has(item.to))
    : ALL_NAV_ITEMS.filter((item) => item.roles.some((role) => user.roles.includes(role)));
  const sectionOrder = ['work', 'care', 'cash', 'admin'];
  const groups = sectionOrder
    .map((id) => ({
      id,
      label: isSoloPractitioner && id === 'work' ? 'Mon activité' : GROUP_LABELS[id],
      items: visible.filter((item) => item.section === id),
    }))
    .filter((group) => group.items.length > 0);

  const primaryRoleLabel = isSoloPractitioner
    ? 'Praticien indépendant'
    : user.roles.includes('PRATICIEN')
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

  return (
    <AdminShell
      brandTo="/pro/dashboard"
      navLabel="Navigation cabinet"
      groups={groups}
      userName={user.nomComplet}
      userMeta={`${primaryRoleLabel} · ${user.cabinetNom || user.cabinetSlug || 'Cabinet'}`}
      workspaceLabel={isSoloPractitioner ? 'Praticien indépendant' : 'Espace cabinet'}
      userId={user.id}
      notificationsPath="/pro/notifications"
      settingsTo="/pro/parametres"
      onLogout={() => void handleLogout()}
    />
  );
};
