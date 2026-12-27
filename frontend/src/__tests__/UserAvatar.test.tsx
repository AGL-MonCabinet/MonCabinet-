import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { UserAvatar } from '../components/ui/UserAvatar';
import { AvatarPicker } from '../components/ui/AvatarPicker';
import { AVATAR_VARIANTS, useAvatarStore } from '../stores/avatarStore';

describe('UserAvatar & AvatarPicker', () => {
  beforeEach(() => {
    useAvatarStore.setState({ preferences: {} });
  });

  it('utilise uniquement des variantes géométriques abstraites sans visage', () => {
    const ids = AVATAR_VARIANTS.map((v) => v.id);
    expect(ids).toEqual(['bauhaus', 'marble', 'ring', 'sunset', 'pixel']);
    expect(ids).not.toContain('beam');
  });

  it('génère un avatar SVG déterministe basé sur l’identifiant utilisateur', () => {
    const { container, rerender } = render(<UserAvatar id={42} name="Dr Aminata Diallo" size="md" />);
    const firstSvg = container.querySelector('svg')?.outerHTML;
    expect(firstSvg).toBeTruthy();

    rerender(<UserAvatar id={42} name="Dr Aminata Diallo" size="md" />);
    const secondSvg = container.querySelector('svg')?.outerHTML;
    expect(secondSvg).toBe(firstSvg);

    rerender(<UserAvatar id={99} name="Dr Aminata Diallo" size="md" />);
    const otherSvg = container.querySelector('svg')?.outerHTML;
    expect(otherSvg).toBeTruthy();
    expect(otherSvg).not.toBe(firstSvg);
  });

  it('conserve une photo de profil personnalisée et bascule en fallback si le chargement échoue', () => {
    const { container } = render(
      <UserAvatar id={7} name="Mariam Touré" src="https://cdn.example.com/photo.jpg" size="lg" />
    );
    const img = screen.getByRole('img', { name: 'Mariam Touré' }) as HTMLImageElement;
    expect(img).toHaveAttribute('src', 'https://cdn.example.com/photo.jpg');
    expect(container.querySelector('svg')).toBeNull();

    fireEvent.error(img);
    expect(container.querySelector('svg')).toBeTruthy();
  });

  it('affiche les initiales en secours lorsqu’aucun seed ni photo n’est fourni', () => {
    render(<UserAvatar id="" name="" size="sm" />);
    expect(screen.getByText('MC')).toBeInTheDocument();
  });

  it('permet de parcourir la galerie, régénérer et sauvegarder une préférence via AvatarPicker', () => {
    render(<AvatarPicker userId={123} userName="Sophie Kouadio" />);

    expect(screen.getByText('Avatar abstrait')).toBeInTheDocument();
    const proposals = screen.getAllByRole('button', { name: 'Sélectionner cet avatar' });
    expect(proposals).toHaveLength(8);

    fireEvent.click(screen.getByRole('button', { name: 'Ring' }));
    fireEvent.click(screen.getByRole('button', { name: /Autres propositions/i }));
    const updatedProposals = screen.getAllByRole('button', { name: 'Sélectionner cet avatar' });
    fireEvent.click(updatedProposals[2]);

    fireEvent.click(screen.getByRole('button', { name: /Confirmer/i }));

    const saved = useAvatarStore.getState().preferences['123'];
    expect(saved).toBeDefined();
    expect(saved.variant).toBe('ring');
  });
});
