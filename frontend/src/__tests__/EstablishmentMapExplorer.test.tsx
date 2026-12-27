import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EstablishmentMapExplorer } from '../components/public/EstablishmentMapExplorer';

const { apiFetchMock } = vi.hoisted(() => ({ apiFetchMock: vi.fn() }));

vi.mock('../lib/api', () => ({ apiFetch: apiFetchMock }));
vi.mock('leaflet', () => ({ default: { divIcon: () => ({}) } }));
vi.mock('react-leaflet', () => {
  const passthrough = ({ children }: { children?: React.ReactNode }) => <>{children}</>;
  return {
    Circle: () => null,
    MapContainer: ({ children }: { children?: React.ReactNode }) => <div data-testid="map">{children}</div>,
    Marker: ({
      children,
      eventHandlers,
    }: {
      children?: React.ReactNode;
      eventHandlers?: { click?: () => void };
    }) => (
      <button type="button" data-testid="map-marker" onClick={() => eventHandlers?.click?.()}>
        {children}
      </button>
    ),
    Popup: passthrough,
    TileLayer: () => null,
    useMap: () => ({ flyTo: vi.fn(), fitBounds: vi.fn(), setView: vi.fn() }),
  };
});
vi.mock('react-leaflet-cluster', () => ({
  default: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
}));

const entries = [
  {
    id: 1,
    slug: 'clinique-cocody',
    nom: 'Clinique Cocody',
    description: 'Soins',
    categorie: 'Clinique',
    adresse: 'Riviera 2',
    commune: 'Cocody, Abidjan',
    latitude: 5.345,
    longitude: -4.025,
    imageUrl: null,
    specialitePrincipale: 'Médecine générale',
    specialites: ['Médecine générale', 'Pédiatrie'],
  },
  {
    id: 2,
    slug: 'laboratoire-plateau',
    nom: 'Laboratoire Plateau',
    description: 'Analyses',
    categorie: 'Laboratoire',
    adresse: 'Avenue Chardy',
    commune: 'Plateau',
    latitude: 5.32,
    longitude: -4.01,
    imageUrl: null,
    specialitePrincipale: 'Biologie médicale',
    specialites: ['Biologie médicale'],
  },
];

function renderExplorer() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <EstablishmentMapExplorer />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('EstablishmentMapExplorer', () => {
  beforeEach(() => {
    apiFetchMock.mockReset();
  });

  it('affiche les établissements publiés sur une carte plein écran sans recherche', async () => {
    apiFetchMock.mockResolvedValue(entries);
    renderExplorer();

    expect(await screen.findByRole('heading', { name: 'Établissements déjà inscrits' })).toBeInTheDocument();
    expect(screen.queryByPlaceholderText('Nom, commune, spécialité…')).not.toBeInTheDocument();
    expect(screen.getByTestId('map')).toBeInTheDocument();
    expect(await screen.findByText('2 établissements')).toBeInTheDocument();
    const markers = await screen.findAllByTestId('map-marker');
    expect(markers).toHaveLength(2);
    fireEvent.click(markers[0]);
    expect(await screen.findAllByText('Clinique Cocody')).toHaveLength(1);
    expect(apiFetchMock).toHaveBeenCalledWith('/api/public/establishments/map');
  });

  it('garde la carte visible quand aucun établissement publié n’est disponible', async () => {
    apiFetchMock.mockResolvedValue([]);
    renderExplorer();

    expect(await screen.findByRole('heading', { name: 'Établissements déjà inscrits' })).toBeInTheDocument();
    expect(screen.getByTestId('map')).toBeInTheDocument();
  });
});
