import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { MonCabinetChatWidget } from '../components/chat/MonCabinetChatWidget';

vi.mock('../components/ui/SignalOrb', () => ({
  default: () => <span data-testid="signal-orb" />,
}));

vi.mock('../components/ui/LatticeLoader', () => ({
  default: ({ label }: { label?: string }) => <span data-testid="lattice-loader">{label}</span>,
}));

describe('MonCabinetChatWidget', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('shows hover tooltip and opens welcome panel with suggestions', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <MonCabinetChatWidget />
      </MemoryRouter>
    );

    const bubble = screen.getByRole('button', { name: /ouvrir l’assistant moncabinet/i });
    await user.hover(bubble);
    expect(screen.getByRole('tooltip')).toHaveTextContent(/besoin d’aide/i);

    await user.click(bubble);
    expect(screen.getByRole('dialog', { name: /assistant moncabinet/i })).toBeInTheDocument();
    expect(screen.getByText(/bonjour ! bienvenue sur moncabinet/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /je souhaite inscrire mon cabinet/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /comprendre les tarifs/i })).toBeInTheDocument();
  });

  it('sends a message and renders assistant reply with safe navigation action', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        conversationId: 'conv-12345678',
        message: 'Pour inscrire votre cabinet, suivez le **formulaire en ligne**.',
        actions: [
          { label: 'Inscrire mon cabinet', type: 'NAVIGATE', route: '/inscription-cabinet' },
          { label: 'Lien invalide', type: 'NAVIGATE', route: 'https://evil.example' },
        ],
        suggestions: ['Quels documents fournir ?'],
      }),
    } as Response);

    render(
      <MemoryRouter initialEntries={['/cabinets']}>
        <MonCabinetChatWidget />
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /ouvrir l’assistant moncabinet/i }));
    await user.click(screen.getByRole('button', { name: /je souhaite inscrire mon cabinet/i }));

    await waitFor(() => {
      expect(screen.getByText(/formulaire en ligne/i)).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /^inscrire mon cabinet$/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /lien invalide/i })).not.toBeInTheDocument();
  });

  it('shows graceful error message when backend or Groq is unavailable', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      json: async () => ({
        message: "L'assistant est momentanément indisponible.",
      }),
    } as Response);

    render(
      <MemoryRouter initialEntries={['/']}>
        <MonCabinetChatWidget />
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /ouvrir l’assistant moncabinet/i }));
    const input = screen.getByLabelText(/message pour l’assistant/i);
    await user.type(input, 'Bonjour{Enter}');

    await waitFor(() => {
      expect(screen.getByText(/momentanément indisponible/i)).toBeInTheDocument();
    });
  });

  it('is hidden on super-admin routes', () => {
    render(
      <MemoryRouter initialEntries={['/super-admin']}>
        <MonCabinetChatWidget />
      </MemoryRouter>
    );

    expect(screen.queryByRole('button', { name: /assistant moncabinet/i })).not.toBeInTheDocument();
  });
});
