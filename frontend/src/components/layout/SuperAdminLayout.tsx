import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Building2,
  CreditCard,
  LayoutDashboard,
  LifeBuoy,
  Repeat,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { AdminShell } from './AdminShell';

const PLATFORM = [
  { to: '/super-admin', label: 'Vue générale', icon: <LayoutDashboard />, end: true },
  { to: '/super-admin/etablissements', label: 'Établissements', icon: <Building2 /> },
  { to: '/super-admin/verifications', label: 'Vérifications', icon: <ShieldCheck /> },
  { to: '/super-admin/utilisateurs', label: 'Utilisateurs', icon: <Users /> },
];

const BUSINESS = [
  { to: '/super-admin/abonnements', label: 'Abonnements', icon: <Repeat /> },
  { to: '/super-admin/paiements', label: 'Paiements', icon: <CreditCard /> },
  { to: '/super-admin/statistiques', label: 'Statistiques', icon: <BarChart3 /> },
];

const SYSTEM = [
  { to: '/super-admin/support', label: 'Support', icon: <LifeBuoy /> },
  { to: '/super-admin/notifications', label: 'Notifications', icon: <Bell /> },
  { to: '/super-admin/parametres', label: 'Paramètres système', icon: <Settings /> },
];

export const SuperAdminLayout: React.FC = () => {
  const { user, clearSession } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    clearSession();
    navigate('/connexion');
  };

  return (
    <AdminShell
      brandTo="/super-admin"
      navLabel="Navigation Super Admin"
      groups={[
        { id: 'platform', label: 'Plateforme', items: PLATFORM },
        { id: 'business', label: 'Activité', items: BUSINESS },
        { id: 'system', label: 'Système', items: SYSTEM },
      ]}
      userName={user?.nomComplet || 'Super Admin'}
      userMeta="Super administration"
      workspaceLabel="Plateforme"
      userId={user?.id}
      notificationsPath="/super-admin/notifications"
      settingsTo="/super-admin/parametres"
      onLogout={handleLogout}
    />
  );
};
