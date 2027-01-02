import React, { useEffect } from 'react';
import { Navigate, Route, Routes, Link, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuthStore } from './stores/authStore';
import { useThemeStore } from './stores/themeStore';
import type { Role } from './types/api';
import { ToastContainer } from './components/ui/ToastContainer';
import { PwaLifecycleManager } from './components/pwa/PwaStatusAndInstall';
import { MonCabinetChatWidget } from './components/chat/MonCabinetChatWidget';
import { Button } from './components/ui/Button';

// Layouts
import { PublicLayout } from './components/layout/PublicLayout';
import { PatientLayout } from './components/layout/PatientLayout';
import { ProLayout } from './components/layout/ProLayout';
import { SuperAdminLayout } from './components/layout/SuperAdminLayout';

// Public & Onboarding pages
import { LandingClinicsPage } from './pages/public/LandingClinicsPage';
import { LandingPatientsPage } from './pages/public/LandingPatientsPage';
import { LoginPage } from './pages/public/LoginPage';
import { RegistrationChoicePage } from './pages/public/RegistrationChoicePage';
import { CabinetRegistrationPage } from './pages/public/CabinetRegistrationPage';
import { DossierTrackingPage } from './pages/public/DossierTrackingPage';
import { CabinetPortalPage } from './pages/public/CabinetPortalPage';
import { PublicInfoPage } from './pages/public/PublicInfoPage';
import { PatientSpacePage } from './pages/public/PatientSpacePage';

// Patient authenticated pages
import { PatientDoctorDetailPage } from './pages/patient/PatientDoctorDetailPage';
import { PatientClinicDetailPage } from './pages/patient/PatientClinicDetailPage';
import { PatientBookingPage } from './pages/patient/PatientBookingPage';
import { PatientAppointmentsPage } from './pages/patient/PatientAppointmentsPage';
import { PatientHistoryPage } from './pages/patient/PatientHistoryPage';
import { PatientMedicalRecordPage } from './pages/patient/PatientMedicalRecordPage';
import { PatientFavoritesPage } from './pages/patient/PatientFavoritesPage';
import { PatientNotificationsPage } from './pages/patient/PatientNotificationsPage';
import { PatientProfilePage } from './pages/patient/PatientProfilePage';
import { PatientSettingsPage } from './pages/patient/PatientSettingsPage';

// Pro pages
import { DashboardPage } from './pages/pro/DashboardPage';
import { AgendaPage } from './pages/pro/AgendaPage';
import { PatientsPage } from './pages/pro/PatientsPage';
import { DossierMedicalPage } from './pages/pro/DossierMedicalPage';
import { NewConsultationPage } from './pages/pro/NewConsultationPage';
import { ConsultationHistoryPage } from './pages/pro/ConsultationHistoryPage';
import { OrdonnancesPage } from './pages/pro/OrdonnancesPage';
import { MedicalDocumentsPage } from './pages/pro/MedicalDocumentsPage';
import { FacturationPage } from './pages/pro/FacturationPage';
import { CaissePage } from './pages/pro/CaissePage';
import { CashierPaymentPage } from './pages/pro/CashierPaymentPage';
import { CashierJournalPage } from './pages/pro/CashierJournalPage';
import { CashierClosingPage } from './pages/pro/CashierClosingPage';
import { AdminDoctorsPage } from './pages/pro/AdminDoctorsPage';
import { PersonnelPage } from './pages/pro/PersonnelPage';
import { AdminServicesPage } from './pages/pro/AdminServicesPage';
import { RapportsPage } from './pages/pro/RapportsPage';
import { AdminRolesPermissionsPage } from './pages/pro/AdminRolesPermissionsPage';
import { PostApprovalSetupPage } from './pages/pro/PostApprovalSetupPage';
import { ParametresPage } from './pages/pro/ParametresPage';
import { AidePage } from './pages/pro/AidePage';

// Super Admin pages
import { SuperAdminDashboardPage } from './pages/superadmin/SuperAdminDashboardPage';
import { SuperAdminEstablishmentsPage } from './pages/superadmin/SuperAdminEstablishmentsPage';
import { SuperAdminEstablishmentDetailPage } from './pages/superadmin/SuperAdminEstablishmentDetailPage';
import { SuperAdminVerificationsPage } from './pages/superadmin/SuperAdminVerificationsPage';
import { SuperAdminUsersPage } from './pages/superadmin/SuperAdminUsersPage';
import { SuperAdminSubscriptionsPage } from './pages/superadmin/SuperAdminSubscriptionsPage';
import { SuperAdminPaymentsPage } from './pages/superadmin/SuperAdminPaymentsPage';
import { SuperAdminStatsPage } from './pages/superadmin/SuperAdminStatsPage';
import { SuperAdminSupportPage } from './pages/superadmin/SuperAdminSupportPage';
import { SuperAdminSettingsPage } from './pages/superadmin/SuperAdminSettingsPage';
import { NotificationsPage } from './pages/shared/NotificationsPage';

const UnauthorizedScreen: React.FC<{ fallbackTo: string }> = ({ fallbackTo }) => (
  <div className="mx-auto my-12 max-w-md rounded-2xl border border-rose-500/30 bg-light-surface p-8 text-center shadow-sm dark:bg-dark-surface">
    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
      <ShieldAlert className="h-6 w-6" />
    </div>
    <h1 className="mt-4 font-display text-xl font-semibold text-light-text-primary dark:text-dark-text-primary">
      Accès non autorisé
    </h1>
    <p className="mt-2 text-sm text-light-text-secondary dark:text-dark-text-secondary">
      Vos habilitations actuelles ne permettent pas d'ouvrir cette section (cloisonnement RBAC & secret médical).
    </p>
    <div className="mt-6 flex justify-center">
      <Link to={fallbackTo}>
        <Button variant="primary">Revenir à mon accueil</Button>
      </Link>
    </div>
  </div>
);

const RoleRoute: React.FC<{
  allowed: Role[];
  fallbackTo?: string;
  loginTo?: string;
  children: React.ReactNode;
}> = ({
  allowed,
  fallbackTo = '/pro/dashboard',
  loginTo = '/connexion',
  children,
}) => {
  const user = useAuthStore((s) => s.user);
  if (!user) return <Navigate to={loginTo} replace />;
  const ok = user.roles.some((r) => allowed.includes(r));
  if (!ok) {
    const resolvedFallback = user.roles.includes('PATIENT')
      ? '/patient'
      : user.roles.includes('SUPER_ADMIN')
        ? '/super-admin'
        : fallbackTo;
    return <UnauthorizedScreen fallbackTo={resolvedFallback} />;
  }
  return <>{children}</>;
};

const PatientBookingRoute: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const location = useLocation();
  const next = `/patient/reserver${location.search}`;
  if (!user) {
    const cabinet = new URLSearchParams(location.search).get('cabinet');
    const params = new URLSearchParams({ next });
    if (cabinet) params.set('cabinet', cabinet);
    return <Navigate to={`/espace-patient-acces?${params.toString()}`} replace />;
  }
  if (!user.roles.includes('PATIENT')) return <Navigate to="/connexion" replace />;
  return <Navigate to={next} replace />;
};

export function App() {
  const initTheme = useThemeStore((s) => s.init);

  useEffect(() => {
    initTheme();
  }, [initTheme]);

  return (
    <>
      <PwaLifecycleManager />
      <ToastContainer />
      <MonCabinetChatWidget />
      <Routes>
        {/* Public & Onboarding */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPatientsPage />} />
          <Route path="/cabinets" element={<LandingClinicsPage />} />
          <Route path="/cabinets-cliniques" element={<LandingClinicsPage />} />
          <Route path="/patients" element={<Navigate to="/" replace />} />
          <Route path="/inscription" element={<RegistrationChoicePage />} />
          <Route path="/suivi-dossier" element={<DossierTrackingPage />} />
          <Route path="/suivi-dossier/:code" element={<DossierTrackingPage />} />
          <Route path="/reserver" element={<PatientBookingRoute />} />
          <Route path="/prendre-rdv" element={<PatientBookingRoute />} />
          <Route path="/c/:slug" element={<CabinetPortalPage />} />
          <Route path="/aide" element={<PublicInfoPage page="aide" />} />
          <Route path="/service-client" element={<PublicInfoPage page="service-client" />} />
          <Route path="/mentions-legales" element={<PublicInfoPage page="mentions-legales" />} />
          <Route path="/confidentialite" element={<PublicInfoPage page="confidentialite" />} />
          <Route path="/cgu" element={<PublicInfoPage page="cgu" />} />
          <Route path="/cookies" element={<PublicInfoPage page="cookies" />} />
        </Route>
        <Route path="/connexion" element={<LoginPage />} />
        <Route path="/inscription-cabinet" element={<CabinetRegistrationPage />} />
        <Route path="/inscription/cabinet" element={<Navigate to="/inscription-cabinet" replace />} />
        <Route path="/espace-patient-acces" element={<PatientSpacePage />} />
        <Route path="/inscription-patient" element={<PatientSpacePage />} />

        {/* Patient Authenticated Space */}
        <Route
          path="/patient"
          element={
            <RoleRoute allowed={['PATIENT']} fallbackTo="/cabinets" loginTo="/espace-patient-acces">
              <PatientLayout />
            </RoleRoute>
          }
        >
          <Route index element={<Navigate to="/" replace />} />
          <Route path="recherche" element={<Navigate to="/" replace />} />
          <Route path="medecins/:doctorId" element={<PatientDoctorDetailPage />} />
          <Route path="cliniques/:slug" element={<PatientClinicDetailPage />} />
          <Route path="reserver" element={<PatientBookingPage />} />
          <Route path="prendre-rdv" element={<PatientBookingPage />} />
          <Route path="rendez-vous" element={<PatientAppointmentsPage />} />
          <Route path="historique" element={<PatientHistoryPage />} />
          <Route path="dossier-medical" element={<PatientMedicalRecordPage />} />
          <Route path="favoris" element={<PatientFavoritesPage />} />
          <Route path="notifications" element={<PatientNotificationsPage />} />
          <Route path="profil" element={<PatientProfilePage />} />
          <Route path="parametres" element={<PatientSettingsPage />} />
          <Route path="tableau-de-bord" element={<Navigate to="/patient" replace />} />
          <Route path="etablissements" element={<Navigate to="/patient/recherche?vue=cliniques" replace />} />
          <Route path="dossier" element={<Navigate to="/patient/dossier-medical" replace />} />
          <Route path="profil-sante" element={<Navigate to="/patient/dossier-medical" replace />} />
        </Route>

        {/* Legacy /mon-espace-patient redirect */}
        <Route path="/mon-espace-patient" element={<Navigate to="/patient" replace />} />

        {/* Pro Staff Workspace */}
        <Route
          path="/pro"
          element={
            <RoleRoute allowed={['RESPONSABLE', 'PRATICIEN', 'SECRETAIRE', 'CAISSIERE']} fallbackTo="/connexion">
              <ProLayout />
            </RoleRoute>
          }
        >
          <Route index element={<Navigate to="/pro/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route
            path="agenda"
            element={
              <RoleRoute allowed={['RESPONSABLE', 'PRATICIEN', 'SECRETAIRE']}>
                <AgendaPage />
              </RoleRoute>
            }
          />
          <Route
            path="patients"
            element={
              <RoleRoute allowed={['RESPONSABLE', 'PRATICIEN', 'SECRETAIRE', 'CAISSIERE']}>
                <PatientsPage />
              </RoleRoute>
            }
          />
          {/* Medical routes: STRICTLY PRATICIEN ONLY */}
          <Route
            path="dossiers"
            element={
              <RoleRoute allowed={['PRATICIEN']}>
                <DossierMedicalPage />
              </RoleRoute>
            }
          />
          <Route
            path="dossiers/:patientId"
            element={
              <RoleRoute allowed={['PRATICIEN']}>
                <DossierMedicalPage />
              </RoleRoute>
            }
          />
          <Route
            path="nouvelle-consultation"
            element={
              <RoleRoute allowed={['PRATICIEN']}>
                <NewConsultationPage />
              </RoleRoute>
            }
          />
          <Route
            path="historique-consultations"
            element={
              <RoleRoute allowed={['PRATICIEN']}>
                <ConsultationHistoryPage />
              </RoleRoute>
            }
          />
          <Route
            path="ordonnances"
            element={
              <RoleRoute allowed={['PRATICIEN']}>
                <OrdonnancesPage />
              </RoleRoute>
            }
          />
          <Route
            path="documents-medicaux"
            element={
              <RoleRoute allowed={['PRATICIEN']}>
                <MedicalDocumentsPage />
              </RoleRoute>
            }
          />

          {/* Cashier & Billing routes */}
          <Route
            path="caisse"
            element={
              <RoleRoute allowed={['CAISSIERE', 'RESPONSABLE']}>
                <CaissePage />
              </RoleRoute>
            }
          />
          <Route
            path="encaissement"
            element={
              <RoleRoute allowed={['CAISSIERE', 'RESPONSABLE']}>
                <CashierPaymentPage />
              </RoleRoute>
            }
          />
          <Route
            path="journal-caisse"
            element={
              <RoleRoute allowed={['CAISSIERE', 'RESPONSABLE']}>
                <CashierJournalPage />
              </RoleRoute>
            }
          />
          <Route
            path="cloture-caisse"
            element={
              <RoleRoute allowed={['CAISSIERE', 'RESPONSABLE']}>
                <CashierClosingPage />
              </RoleRoute>
            }
          />
          <Route
            path="facturation"
            element={
              <RoleRoute allowed={['CAISSIERE', 'RESPONSABLE']}>
                <FacturationPage />
              </RoleRoute>
            }
          />

          {/* Clinic Admin routes */}
          <Route
            path="medecins"
            element={
              <RoleRoute allowed={['RESPONSABLE']}>
                <AdminDoctorsPage />
              </RoleRoute>
            }
          />
          <Route
            path="personnel"
            element={
              <RoleRoute allowed={['RESPONSABLE']}>
                <PersonnelPage />
              </RoleRoute>
            }
          />
          <Route
            path="services"
            element={
              <RoleRoute allowed={['RESPONSABLE']}>
                <AdminServicesPage />
              </RoleRoute>
            }
          />
          <Route
            path="rapports"
            element={
              <RoleRoute allowed={['RESPONSABLE']}>
                <RapportsPage />
              </RoleRoute>
            }
          />
          <Route
            path="roles-permissions"
            element={
              <RoleRoute allowed={['RESPONSABLE']}>
                <AdminRolesPermissionsPage />
              </RoleRoute>
            }
          />
          <Route
            path="configuration"
            element={
              <RoleRoute allowed={['RESPONSABLE']}>
                <PostApprovalSetupPage />
              </RoleRoute>
            }
          />
          <Route
            path="parametres"
            element={
              <RoleRoute allowed={['RESPONSABLE', 'PRATICIEN', 'SECRETAIRE', 'CAISSIERE']}>
                <ParametresPage />
              </RoleRoute>
            }
          />
          <Route path="aide" element={<AidePage />} />
          <Route path="notifications" element={<NotificationsPage />} />
        </Route>

        {/* Super Admin Portal */}
        <Route
          path="/super-admin"
          element={
            <RoleRoute allowed={['SUPER_ADMIN']} fallbackTo="/connexion">
              <SuperAdminLayout />
            </RoleRoute>
          }
        >
          <Route index element={<SuperAdminDashboardPage />} />
          <Route path="etablissements" element={<SuperAdminEstablishmentsPage />} />
          <Route path="etablissements/:id" element={<SuperAdminEstablishmentDetailPage />} />
          <Route path="verifications" element={<SuperAdminVerificationsPage />} />
          <Route path="utilisateurs" element={<SuperAdminUsersPage />} />
          <Route path="abonnements" element={<SuperAdminSubscriptionsPage />} />
          <Route path="paiements" element={<SuperAdminPaymentsPage />} />
          <Route path="statistiques" element={<SuperAdminStatsPage />} />
          <Route path="support" element={<SuperAdminSupportPage />} />
          <Route path="parametres" element={<SuperAdminSettingsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
        </Route>

        <Route
          path="*"
          element={
            <main className="flex min-h-screen flex-col items-center justify-center bg-light-surface px-4 text-center text-light-on-surface dark:bg-dark-surface dark:text-dark-on-surface">
              <p className="font-mono text-sm font-semibold text-light-primary dark:text-dark-primary">404</p>
              <h1 className="mt-2 font-headline text-headline-lg">Page introuvable</h1>
              <p className="mt-2 max-w-md font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                L&apos;adresse demandée n&apos;existe pas ou a été déplacée.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Link to="/">
                  <Button variant="primary">Accueil patients</Button>
                </Link>
                <Link to="/cabinets">
                  <Button variant="secondary">Espace cabinets</Button>
                </Link>
              </div>
            </main>
          }
        />
      </Routes>
    </>
  );
}

export default App;
