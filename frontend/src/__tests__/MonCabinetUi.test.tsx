import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import manifestRaw from '../../public/manifest.webmanifest?raw';
import swContent from '../../public/sw.js?raw';
import App from '../App';
import { apiFetch } from '../lib/api';
import type { CabinetSummary, Patient } from '../types/api';
import { useAuthStore, DEMO_PATIENT_ACCESS_TOKEN } from '../stores/authStore';
import { useAvatarStore } from '../stores/avatarStore';
import { useThemeStore } from '../stores/themeStore';
import { useNetworkStore } from '../stores/networkStore';

const renderAt = (route: string) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[route]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>
  );
};

describe('API de démonstration locale', () => {
  it('simule les lectures, mutations et erreurs sans appeler le backend', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const cabinets = await apiFetch<CabinetSummary[]>('/api/public/cabinets');
    expect(cabinets.length).toBeGreaterThan(0);

    const created = await apiFetch<Patient>('/api/patients', {
      method: 'POST',
      body: JSON.stringify({
        nom: 'Test',
        prenom: 'Locale',
        telephone: '+225 07 00 00 00 00',
      }),
    });
    const patients = await apiFetch<{ content: Patient[] }>('/api/patients?size=100');
    expect(patients.content.some((patient) => patient.id === created.id)).toBe(true);

    await expect(
      apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: 'invalide@example.test',
          password: 'incorrect',
          cabinetSlug: 'horizon-abidjan',
        }),
      })
    ).rejects.toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('MonCabinet Frontend Permissions, Theme & PWA', () => {
  beforeEach(() => {
    useAuthStore.getState().clearSession();
    useThemeStore.getState().setPreference('light');
    useNetworkStore.getState().setStatus('online');
  });
  afterEach(() => vi.unstubAllGlobals());

  it('bascule et persiste le mode sombre et le mode clair', () => {
    useThemeStore.getState().setPreference('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('moncabinet-theme')).toBe('dark');

    useThemeStore.getState().setPreference('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(localStorage.getItem('moncabinet-theme')).toBe('light');
  });

  it('bloque l’accès aux dossiers médicaux pour une secrétaire et un responsable non praticien', () => {
    useAuthStore.getState().setSession({
      accessToken: 'fake-jwt',
      refreshToken: 'fake-rt',
      expiresInMs: 900000,
      user: {
        id: 5,
        cabinetId: 1,
        cabinetSlug: 'horizon-abidjan',
        cabinetNom: 'Cabinet Médical Horizon',
        nom: 'Bamba',
        prenom: 'Stéphane',
        nomComplet: 'Stéphane Bamba',
        email: 'gerant@horizon.ci',
        telephone: '+225 01 02 44 55 66',
        roles: ['RESPONSABLE'],
        praticienId: null,
        patientId: null,
      },
    });

    renderAt('/pro/dossiers');
    expect(screen.getByText(/Accès non autorisé/i)).toBeInTheDocument();
  });

  it('affiche l’indicateur hors ligne lorsque le réseau est perdu', async () => {
    useNetworkStore.getState().setStatus('offline');
    renderAt('/');
    expect(await screen.findByText(/Hors ligne/i)).toBeInTheDocument();
  });

  it('sépare les parcours patient et cabinet sur les pages publiques', async () => {
    const patientPage = renderAt('/');
    expect(await screen.findByRole('heading', { name: /Des soins attentifs/ })).toBeInTheDocument();
    const specialtyGallery = within(
      patientPage.getByRole('list', { name: 'Galerie des spécialités médicales' })
    );
    expect(specialtyGallery.getAllByRole('listitem')).toHaveLength(5);
    expect(specialtyGallery.getByRole('listitem', { name: 'Pédiatrie' })).toHaveAttribute(
      'aria-current',
      'true'
    );
    expect(patientPage.queryByText('Urgences SAMU CI')).not.toBeInTheDocument();
    expect(patientPage.queryByText('30+')).not.toBeInTheDocument();
    expect(patientPage.queryByRole('heading', { name: 'Ce que Disent Nos Patients' })).not.toBeInTheDocument();
    expect(patientPage.getByRole('link', { name: /Découvrir l'espace cabinet/ })).toHaveAttribute('href', '/cabinets');
    expect(
      within(patientPage.getByRole('banner'))
        .getByRole('link', { name: 'Mon espace patient' })
        .querySelector('.raised-link-button__front')
    ).toHaveClass('bg-light-secondary', 'dark:bg-dark-secondary');
    expect(patientPage.getByRole('link', { name: 'Mon espace patient' })).toHaveAttribute(
      'href',
      '/espace-patient-acces'
    );
    expect(patientPage.queryByRole('link', { name: 'Connexion cabinet' })).not.toBeInTheDocument();
    patientPage.unmount();

    const cabinetPage = renderAt('/cabinets');
    expect(cabinetPage.getByRole('heading', { name: /Gérez votre cabinet médical/ })).toBeInTheDocument();
    const heroVideo = cabinetPage.container.querySelector('video');
    expect(heroVideo?.autoplay).toBe(true);
    expect(heroVideo?.muted).toBe(true);
    expect(heroVideo?.loop).toBe(true);
    expect(heroVideo?.playsInline).toBe(true);
    expect(heroVideo).toHaveClass('object-cover');
    expect(heroVideo?.querySelector('source')).toHaveAttribute(
      'src',
      'https://videos.pexels.com/video-files/5453379/5453379-hd_1920_1080_25fps.mp4'
    );
    const heroSection = cabinetPage.getByRole('heading', { name: /Gérez votre cabinet médical/ }).closest('section');
    expect(heroSection?.querySelector('img')).toBeNull();
    const dashboardSection = cabinetPage.getByRole('region', { name: /Une vision claire de votre cabinet/ });
    expect(within(dashboardSection).getByRole('img', { name: /Aperçu de démonstration/ })).toBeInTheDocument();
    expect(within(dashboardSection).queryByText(/les données affichées sont fictives/)).not.toBeInTheDocument();
    expect(cabinetPage.getByRole('heading', { name: 'Choisissez le rythme qui vous convient.' })).toBeInTheDocument();
    expect(cabinetPage.getByRole('heading', { name: 'Abonnement mensuel' })).toBeInTheDocument();
    expect(cabinetPage.getByRole('heading', { name: 'Abonnement annuel' })).toBeInTheDocument();
    expect(cabinetPage.getByText('30 000')).toBeInTheDocument();
    expect(cabinetPage.getByText('350 000')).toBeInTheDocument();
    const pricingSection = within(
      cabinetPage.getByRole('region', { name: 'Choisissez le rythme qui vous convient.' })
    );
    const monthlyPlan = within(pricingSection.getAllByRole('article')[0]);
    expect(monthlyPlan.getByRole('link', { name: "Démarrer mes 30 jours d'essai" })).toHaveAttribute(
      'href',
      '/inscription-cabinet'
    );
    const annualPlan = within(pricingSection.getAllByRole('article')[1]);
    expect(cabinetPage.getByText('Recommandé')).toBeInTheDocument();
    expect(monthlyPlan.getByText('Dossiers patients et historique des consultations')).toBeInTheDocument();
    expect(annualPlan.getByText('Facturation, caisse et suivi des paiements')).toBeInTheDocument();
    expect(annualPlan.getByText('-2,8%')).toBeInTheDocument();
    expect(annualPlan.queryByText(/Économisez 10 000 FCFA|29 167/)).not.toBeInTheDocument();
    const annualCheckmark = annualPlan.getByText('Rappels SMS inclus').closest('li')?.querySelector('span');
    expect(annualCheckmark).toHaveClass('bg-brand-violet', 'text-white');
    expect(annualPlan.getByRole('link', { name: "Démarrer mes 30 jours d'essai" })).toHaveAttribute(
      'href',
      '/inscription-cabinet'
    );
    const legalStatusCard = cabinetPage.getByRole('button', {
      name: 'Statut juridique : Promoteur physique ou moral',
    });
    expect(legalStatusCard).toHaveAttribute('aria-pressed', 'false');
    const cardPhotos = [
      ['Statut juridique : Promoteur physique ou moral', 'pexels-6097756.jpg'],
      ['Pièces officielles : Dépôt et suivi en ligne', 'pexels-6097797.jpg'],
      ['Confidentialité : Conformité Loi n° 2013-450', 'pexels-4989174.jpg'],
      ['Activation : Mise en service guidée', 'pexels-6303655.jpg'],
    ] as const;
    for (const [label, filename] of cardPhotos) {
      const card = cabinetPage.getByRole('button', { name: label });
      const images = Array.from(card.querySelectorAll('img'));
      expect(images).toHaveLength(1);
      expect(images.every((image) => image.getAttribute('src')?.includes(filename))).toBe(true);
      expect(images.every((image) => image.getAttribute('loading') === 'lazy')).toBe(true);
      expect(card.children[0].children[1].querySelector('img')).toBeNull();
    }
    expect(within(legalStatusCard).getAllByRole('status', { name: 'Chargement en cours' }).length).toBeGreaterThan(0);
    expect(within(legalStatusCard).queryByText('01 / 04')).not.toBeInTheDocument();
    expect(within(legalStatusCard).queryByText('Cliquez pour découvrir')).not.toBeInTheDocument();
    fireEvent.click(legalStatusCard);
    expect(legalStatusCard).toHaveAttribute('aria-pressed', 'true');
    expect(within(legalStatusCard).getByText(/Pour un praticien indépendant/)).toBeInTheDocument();
    fireEvent.click(legalStatusCard);
    expect(legalStatusCard).toHaveAttribute('aria-pressed', 'false');
    expect(cabinetPage.getByRole('heading', { name: 'Parlons du quotidien de votre établissement.' })).toBeInTheDocument();
    expect(cabinetPage.getByText('contact@moncabinet.ci')).toBeInTheDocument();
    expect(cabinetPage.queryByRole('heading', { name: 'Restez informé des évolutions de MonCabinet' })).not.toBeInTheDocument();
    expect(cabinetPage.queryByRole('button', { name: "M'inscrire" })).not.toBeInTheDocument();
    expect(cabinetPage.queryByRole('button', { name: 'Se désinscrire' })).not.toBeInTheDocument();
    expect(
      within(cabinetPage.getByRole('banner'))
        .getByRole('link', { name: 'Créer mon cabinet' })
        .querySelector('.raised-link-button__front')
    ).toHaveClass('bg-light-secondary', 'dark:bg-dark-secondary');
    expect(within(cabinetPage.getByRole('main')).getAllByRole('link', { name: 'Créer mon cabinet' })[0]).toHaveClass(
      'bg-light-primary'
    );
    cabinetPage.getAllByRole('link', { name: 'Connexion cabinet' }).forEach((link) => {
      expect(link).toHaveAttribute('href', '/connexion');
    });
    expect(cabinetPage.queryByRole('link', { name: 'Mon espace patient' })).not.toBeInTheDocument();
  });

  it('propose des parcours distincts pour une première visite patient et une inscription cabinet', () => {
    renderAt('/inscription');
    expect(screen.getByRole('heading', { name: /Quel espace souhaitez-vous rejoindre/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Créer mon espace patient/ })).toHaveAttribute('href', '/inscription-patient');
    expect(screen.getByRole('link', { name: /Inscrire un cabinet/ })).toHaveAttribute('href', '/inscription-cabinet');
  });

  it('redirige les accès non authentifiés vers le parcours correspondant à leur profil', async () => {
    renderAt('/patient');
    expect(await screen.findByRole('heading', { name: 'Mon espace patient' })).toBeInTheDocument();
  });

  it('ouvre le tableau de bord de démonstration sans identifiants en mode développement', async () => {
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      unobserve() {}
      disconnect() {}
    });
    const { container } = renderAt('/connexion');
    const authCard = container.querySelector('main > .auth-page-card');
    expect(authCard).toHaveClass('max-w-6xl', 'rounded-2xl');

    const form = screen.getByRole('button', { name: /Se connecter/ }).closest('form');
    expect(form).not.toBeNull();
    if (!form) throw new Error('Formulaire de connexion introuvable.');
    expect(form.noValidate).toBe(true);

    fireEvent.submit(form);

    expect(await screen.findByRole('heading', { name: 'Tableau de bord' })).toBeInTheDocument();
    expect(
      screen.getByText(/Cabinet Médical Les Palmiers · Pilotage du cabinet/)
    ).toBeInTheDocument();
    expect(screen.getByText('Fatou Bamba')).toBeInTheDocument();
    expect(screen.getByText(/Dr Moussa Traoré/)).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: '7 jours' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('button', { name: 'Encaisser' })).toHaveClass('border-zinc-200');
    expect(await screen.findByRole('button', { name: 'Marquer arrivé' })).toBeInTheDocument();
    expect(localStorage.getItem('moncabinet-auth-v1')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Marquer arrivé' }));
    expect(await screen.findByText('Arrivé')).toBeInTheDocument();
  });

  it('permet de rechercher une route accessible depuis le header', async () => {
    useAuthStore.getState().setSession({
      accessToken: 'fake-jwt',
      refreshToken: 'fake-rt',
      expiresInMs: 900000,
      user: {
        id: 6,
        cabinetId: 1,
        cabinetSlug: 'horizon-abidjan',
        cabinetNom: 'Cabinet Médical Horizon',
        nom: 'Koffi',
        prenom: 'Adjoua',
        nomComplet: 'Adjoua Koffi',
        email: 'secretaire@horizon.ci',
        telephone: '+225 07 49 55 66 77',
        roles: ['SECRETAIRE'],
        praticienId: null,
        patientId: null,
      },
    });

    renderAt('/pro/aide');
    const search = screen.getByRole('combobox', { name: 'Rechercher une page' });
    fireEvent.change(search, { target: { value: 'dossiers' } });
    expect(screen.queryByRole('button', { name: 'Accéder à Dossiers médicaux' })).not.toBeInTheDocument();
    expect(screen.getByText('Aucune page trouvée.')).toBeInTheDocument();

    fireEvent.change(search, { target: { value: 'agenda' } });
    fireEvent.click(screen.getByRole('button', { name: 'Accéder à Agenda' }));
    expect(await screen.findByRole('heading', { name: /Agenda & File/ })).toBeInTheDocument();
  });

  it('redirige une réservation publique vers l’authentification patient et expose l’inscription patient', async () => {
    const bookingPage = renderAt('/reserver?cabinet=horizon-abidjan');
    expect(await screen.findByRole('heading', { name: 'Mon espace patient' })).toBeInTheDocument();
    bookingPage.unmount();

    renderAt('/inscription-patient?cabinet=horizon-abidjan');
    expect(await screen.findByRole('heading', { name: 'Créer mon espace patient' })).toBeInTheDocument();
    expect(screen.queryByRole('banner')).not.toBeInTheDocument();
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Retour' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('img', { name: /Photo MonCabinet/ })).toBeInTheDocument();
    expect(screen.getByLabelText('Nom')).toBeInTheDocument();
    expect(screen.getByLabelText('Prénom')).toBeInTheDocument();
    expect(screen.getByLabelText('Adresse e-mail')).toBeInTheDocument();
    expect(screen.getByRole('checkbox')).toBeInTheDocument();
  });

  it('masque les dossiers médicaux et ordonnances dans la barre latérale d’une secrétaire', async () => {
    useAuthStore.getState().setSession({
      accessToken: 'fake-jwt',
      refreshToken: 'fake-rt',
      expiresInMs: 900000,
      user: {
        id: 6,
        cabinetId: 1,
        cabinetSlug: 'horizon-abidjan',
        cabinetNom: 'Cabinet Médical Horizon',
        nom: 'Koffi',
        prenom: 'Adjoua',
        nomComplet: 'Adjoua Koffi',
        email: 'secretaire@horizon.ci',
        telephone: '+225 07 49 55 66 77',
        roles: ['SECRETAIRE'],
        praticienId: null,
        patientId: null,
      },
    });

    renderAt('/pro/aide');
    expect((await screen.findAllByText('Agenda')).length).toBeGreaterThan(0);
    expect(screen.queryByText('Dossiers médicaux')).not.toBeInTheDocument();
    expect(screen.queryByText('Ordonnances')).not.toBeInTheDocument();
    expect(screen.queryByText('Caisse')).not.toBeInTheDocument();
  });

  it('affiche les dossiers médicaux et ordonnances pour un praticien', async () => {
    useAuthStore.getState().setSession({
      accessToken: 'fake-jwt',
      refreshToken: 'fake-rt',
      expiresInMs: 900000,
      user: {
        id: 2,
        cabinetId: 1,
        cabinetSlug: 'horizon-abidjan',
        cabinetNom: 'Cabinet Médical Horizon',
        nom: 'Traoré',
        prenom: 'Dr Moussa',
        nomComplet: 'Dr Moussa Traoré',
        email: 'dr.traore@horizon.ci',
        telephone: '+225 07 08 22 33 44',
        roles: ['PRATICIEN'],
        praticienId: 2,
        patientId: null,
      },
    });

    renderAt('/pro/aide');
    expect(await screen.findByText('Dossiers médicaux', {}, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.getByText('Ordonnances')).toBeInTheDocument();
  });

  it('vérifie la configuration PWA (manifeste standalone et Service Worker sans cache API médicale)', () => {
    const manifest = JSON.parse(manifestRaw);
    expect(manifest.short_name).toBe('MonCabinet');
    expect(manifest.display).toBe('standalone');
    expect(manifest.icons.some((i: { sizes: string }) => i.sizes === '192x192')).toBe(true);
    expect(manifest.icons.some((i: { sizes: string }) => i.sizes === '512x512')).toBe(true);
    expect(manifest.icons.some((i: { purpose: string }) => i.purpose === 'maskable')).toBe(true);

    expect(swContent).toContain("url.pathname.startsWith('/api/')");
    expect(swContent).toContain('OFFLINE');
  });

  it('bloque accès au portail /super-admin pour un responsable cabinet et affiche la navigation pour SUPER_ADMIN', async () => {
    useAuthStore.getState().setSession({
      accessToken: 'fake-jwt',
      refreshToken: 'fake-rt',
      expiresInMs: 900000,
      user: {
        id: 1,
        cabinetId: 1,
        cabinetSlug: 'horizon-abidjan',
        cabinetNom: 'Cabinet Médical Horizon',
        nom: 'Kouassi',
        prenom: 'Jean',
        nomComplet: 'Jean Kouassi',
        email: 'admin@horizon.ci',
        telephone: '+225 07 08 11 22 33',
        roles: ['RESPONSABLE'],
        praticienId: null,
        patientId: null,
      },
    });

    renderAt('/super-admin');
    expect(await screen.findByText(/Accès non autorisé/i)).toBeInTheDocument();

    useAuthStore.getState().setSession({
      accessToken: 'fake-sa-jwt',
      refreshToken: 'fake-rt',
      expiresInMs: 900000,
      user: {
        id: 99,
        cabinetId: null,
        cabinetSlug: null,
        cabinetNom: 'Plateforme MonCabinet CI',
        nom: 'Plateforme',
        prenom: 'Admin',
        nomComplet: 'Admin Plateforme',
        email: 'superadmin@moncabinet.ci',
        telephone: '+225 07 00 00 00 00',
        roles: ['SUPER_ADMIN'],
        praticienId: null,
        patientId: null,
      },
    });

    renderAt('/super-admin');
    expect((await screen.findAllByText('Vérifications')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Établissements').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Abonnements').length).toBeGreaterThan(0);
  });

  it('respecte les paramètres plateforme pour suspendre les inscriptions cabinet', async () => {
    await apiFetch('/api/super-admin/platform-settings', {
      method: 'PUT',
      body: JSON.stringify({
        cabinetRegistrationEnabled: false,
        supportEmail: 'assistance@moncabinet.ci',
      }),
    });

    renderAt('/inscription-cabinet');
    expect(await screen.findByText('Les inscriptions sont temporairement suspendues')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'assistance@moncabinet.ci' })).toHaveAttribute(
      'href',
      'mailto:assistance@moncabinet.ci'
    );
    expect(screen.queryByRole('region', { name: 'Formulaire d’inscription cabinet' })).not.toBeInTheDocument();

    await apiFetch('/api/super-admin/platform-settings', {
      method: 'PUT',
      body: JSON.stringify({
        cabinetRegistrationEnabled: true,
        supportEmail: 'contact@moncabinet.ci',
      }),
    });
  });

  it('affiche une photo patient carrée ou des initiales sans avatar photo par défaut', async () => {
    useAvatarStore.setState({ preferences: {}, photos: {} });
    useAuthStore.getState().setSession({
      accessToken: DEMO_PATIENT_ACCESS_TOKEN,
      refreshToken: DEMO_PATIENT_ACCESS_TOKEN,
      expiresInMs: 900000,
      user: {
        id: 50,
        cabinetId: 1,
        cabinetSlug: 'horizon-abidjan',
        cabinetNom: 'Cabinet Médical Horizon',
        nom: 'Koné',
        prenom: 'Awa',
        nomComplet: 'Awa Koné',
        email: 'awa@patient.ci',
        telephone: '+225 07 11 22 33 44',
        roles: ['PATIENT'],
        praticienId: null,
        patientId: 10,
      },
    });

    renderAt('/patient/profil');

    const placeholder = await screen.findByRole('img', { name: 'Aucune photo de Awa Koné' });
    expect(placeholder).toHaveTextContent('AK');
    expect(placeholder.closest('.rb-spotlight-card')).toHaveClass('h-full', 'w-full');
    expect(placeholder.closest('.h-28')).toHaveClass('w-28', 'sm:h-32', 'sm:w-32');
    expect(screen.queryByRole('img', { name: 'Photo de Awa Koné' })).not.toBeInTheDocument();

    act(() => useAvatarStore.getState().setPhoto(50, 'data:image/png;base64,photo'));
    const photo = await screen.findByRole('img', { name: 'Photo de Awa Koné' });
    expect(photo).toHaveAttribute('src', 'data:image/png;base64,photo');
    expect(photo).toHaveClass('rounded-lg');
    expect(photo).not.toHaveClass('rounded-full');
    act(() => useAvatarStore.getState().removePhoto(50));
  });

  it('affiche l’accueil patient orienté recherche/découverte, le menu avatar complet et bloque l’accès au cabinet', async () => {
    useAuthStore.getState().setSession({
      accessToken: DEMO_PATIENT_ACCESS_TOKEN,
      refreshToken: DEMO_PATIENT_ACCESS_TOKEN,
      expiresInMs: 900000,
      user: {
        id: 50,
        cabinetId: 1,
        cabinetSlug: 'horizon-abidjan',
        cabinetNom: 'Cabinet Médical Horizon',
        nom: 'Koné',
        prenom: 'Awa',
        nomComplet: 'Awa Koné',
        email: 'awa@patient.ci',
        telephone: '+225 07 11 22 33 44',
        roles: ['PATIENT'],
        praticienId: null,
        patientId: 10,
      },
    });

    const patientPage = renderAt('/patient');
    expect(await screen.findByRole('heading', { name: /Trouvez votre médecin et réservez en ligne/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Tableau de bord' })).not.toBeInTheDocument();

    const banner = patientPage.getByRole('banner');
    const desktopNav = within(banner).getByRole('navigation', { name: 'Navigation patient' });
    expect(within(desktopNav).getByRole('link', { name: 'Recherche' })).toHaveAttribute('href', '/patient/recherche');
    expect(within(desktopNav).getByRole('link', { name: 'Spécialités' })).toHaveAttribute('href', '/patient/recherche?vue=specialites');
    expect(within(desktopNav).getByRole('link', { name: 'Rendez-vous' })).toHaveAttribute('href', '/patient/rendez-vous');

    // Search bar, filters, specialty categories, doctors & clinics sections
    expect(screen.getByRole('search', { name: /Rechercher un médecin, une spécialité ou une clinique/i })).toBeInTheDocument();
    expect(screen.getByLabelText('Filtrer par spécialité')).toBeInTheDocument();
    expect(screen.getByLabelText('Localisation')).toBeInTheDocument();
    expect(screen.getByLabelText('Filtrer par disponibilité')).toBeInTheDocument();
    expect(screen.getByLabelText("Filtrer par type d'établissement")).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Explorer par spécialité' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Médecins recommandés' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Cliniques et cabinets disponibles' })).toBeInTheDocument();
    expect(await screen.findByText('Dr Aminata Diallo')).toBeInTheDocument();
    expect(screen.getAllByText('Cabinet Médical Horizon').length).toBeGreaterThan(0);

    // Open patient avatar dropdown menu and verify all 8 required entries
    const avatarTrigger = within(banner).getByRole('button', { name: 'Menu du compte patient' });
    fireEvent.click(avatarTrigger);
    const menu = screen.getByRole('menu', { name: 'Menu patient' });
    expect(within(menu).getByRole('menuitem', { name: 'Mon profil' })).toHaveAttribute('href', '/patient/profil');
    expect(within(menu).getByRole('menuitem', { name: 'Mes rendez-vous' })).toHaveAttribute('href', '/patient/rendez-vous');
    expect(within(menu).getByRole('menuitem', { name: 'Historique de mes consultations' })).toHaveAttribute('href', '/patient/historique');
    expect(within(menu).getByRole('menuitem', { name: 'Mon dossier médical' })).toHaveAttribute('href', '/patient/dossier-medical');
    expect(within(menu).getByRole('menuitem', { name: 'Mes favoris' })).toHaveAttribute('href', '/patient/favoris');
    expect(within(menu).getByRole('menuitem', { name: /Notifications/ })).toHaveAttribute('href', '/patient/notifications');
    expect(within(menu).getByRole('menuitem', { name: 'Paramètres' })).toHaveAttribute('href', '/patient/parametres');
    expect(within(menu).getByRole('menuitem', { name: 'Déconnexion' })).toBeInTheDocument();

    patientPage.unmount();

    // Strict isolation: a PATIENT cannot open the cabinet Pro dashboard
    const blockedPro = renderAt('/pro/dashboard');
    expect(await screen.findByText(/Accès non autorisé/i)).toBeInTheDocument();
    blockedPro.unmount();

    // Distinct patient routes render properly
    const doctorProfile = renderAt('/patient/medecins/3');
    expect(await screen.findByRole('heading', { name: 'Dr Aminata Diallo' })).toBeInTheDocument();
    doctorProfile.unmount();

    const clinicProfile = renderAt('/patient/cliniques/horizon-abidjan');
    expect(await screen.findByRole('heading', { name: 'Cabinet Médical Horizon' })).toBeInTheDocument();
    clinicProfile.unmount();

    const historyPage = renderAt('/patient/historique');
    expect(await screen.findByRole('heading', { name: 'Historique de mes consultations' })).toBeInTheDocument();
    historyPage.unmount();

    useAuthStore.getState().clearSession();
    renderAt('/inscription-cabinet');
    expect(await screen.findByText(/1\. Informations du responsable/i)).toBeInTheDocument();
    expect(screen.queryByRole('banner')).not.toBeInTheDocument();
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument();
    expect(document.querySelector('.dot-field__canvas')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Retour' })).toHaveAttribute('href', '/cabinets');
    const stepsNavigation = screen.getByRole('navigation', { name: "Étapes d'inscription" });
    const registrationForm = screen.getByRole('region', { name: "Formulaire d'inscription cabinet" });
    const registrationPanel = screen.getByTestId('cabinet-registration-panel');
    expect(stepsNavigation.parentElement).toBe(registrationPanel);
    expect(registrationForm.parentElement).toBe(registrationPanel);
    expect(stepsNavigation.querySelectorAll('[data-step-separator]')).toHaveLength(5);
    const activeStep = stepsNavigation.querySelector('[aria-current="step"]');
    expect(activeStep).toHaveTextContent('Responsable');
    expect(activeStep).not.toHaveTextContent('Mot de passe');
    expect(activeStep?.querySelector('[data-step-indicator]')).not.toBeNull();
    expect(screen.getByRole('button', { name: /05 Récapitulatif/ })).toBeDisabled();
    const continueButton = screen.getByRole('button', { name: 'Continuer' });
    expect(continueButton).toHaveClass('raised-link-button', 'raised-registration-button');
    expect(continueButton.querySelector('.raised-link-button__front')).toHaveClass(
      'bg-light-secondary',
      'dark:bg-dark-secondary'
    );
  });

  it('redirige l’accès patient de démonstration directement vers la page de recherche médicale', async () => {
    renderAt('/espace-patient-acces');
    const demoBtn = await screen.findByRole('button', { name: /Accès de démonstration patient/i });
    fireEvent.click(demoBtn);

    expect(await screen.findByRole('heading', { name: /Trouvez votre médecin et réservez en ligne/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Tableau de bord' })).not.toBeInTheDocument();
  });
});
