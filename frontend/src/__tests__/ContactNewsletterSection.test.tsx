import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ContactNewsletterSection } from '../components/public/ContactNewsletterSection';

describe('ContactNewsletterSection', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('shows all contact fields together and confirms a simulated submission without a request', async () => {
    const { container } = render(<ContactNewsletterSection />);
    const formCard = container.querySelector('.max-w-xl');
    expect(formCard).toHaveClass('rounded-2xl');
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Votre demande' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Continuer' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retour' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: "Simuler l'envoi" }));
    expect(screen.getByText("Indiquez le nom de l'établissement.")).toBeInTheDocument();
    expect(screen.getByText('Indiquez le nom du responsable.')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Nom de l'établissement/), {
      target: { value: 'Clinique Cocody' },
    });
    fireEvent.change(screen.getByLabelText(/Type d'établissement/), {
      target: { value: 'Clinique' },
    });
    fireEvent.change(screen.getByLabelText(/Nom et prénom du responsable/), {
      target: { value: 'Awa Koné' },
    });
    fireEvent.change(screen.getByLabelText(/Adresse e-mail professionnelle/), {
      target: { value: 'awa@clinique.ci' },
    });
    fireEvent.change(screen.getByLabelText(/Numéro de téléphone/), {
      target: { value: '+225 07 00 00 00 00' },
    });
    fireEvent.change(screen.getByLabelText(/Objet de la demande/), {
      target: { value: 'Demande de démonstration' },
    });
    fireEvent.change(screen.getByLabelText(/^Message/), {
      target: { value: 'Nous souhaitons organiser une démonstration pour notre équipe.' },
    });
    fireEvent.click(screen.getByLabelText(/J'accepte que MonCabinet/));
    fireEvent.click(screen.getByRole('button', { name: "Simuler l'envoi" }));

    expect(await screen.findByRole('heading', { name: 'Aperçu : message validé' })).toBeInTheDocument();
    expect(screen.getByText(/votre demande n'a pas été transmise/)).toBeInTheDocument();
    expect(screen.getByText(/Référence de simulation : SIM-/)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Terminé' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveClass('min-h-[380px]');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
