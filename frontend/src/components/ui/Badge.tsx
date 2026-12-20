import React from 'react';
import {
  StatutAbonnement,
  StatutDossierCabinet,
  StatutFacture,
  StatutRendezVous,
  StatutSms,
} from '../../types/api';

type Tone =
  | 'green'
  | 'violet'
  | 'amber'
  | 'red'
  | 'slate'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'neutral';

const TONE_MAP: Record<Tone, string> = {
  green: 'bg-light-success-container text-light-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container border-brand-green/15',
  success: 'bg-light-success-container text-light-on-success-container dark:bg-dark-success-container dark:text-dark-on-success-container border-brand-green/15',
  violet: 'bg-light-secondary-container text-light-on-secondary-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container border-brand-violet/20 dark:border-brand-violet-dark/25',
  info: 'bg-light-secondary-container text-light-on-secondary-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container border-brand-violet/20 dark:border-brand-violet-dark/25',
  amber: 'bg-light-warning-container text-light-on-warning-container dark:bg-dark-warning-container dark:text-dark-on-warning-container border-amber-500/20',
  warning: 'bg-light-warning-container text-light-on-warning-container dark:bg-dark-warning-container dark:text-dark-on-warning-container border-amber-500/20',
  red: 'bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container border-error/20',
  danger: 'bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container border-error/20',
  slate: 'bg-light-surface-container text-light-on-surface-variant dark:bg-dark-surface-container-high dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant',
  neutral: 'bg-light-surface-container text-light-on-surface-variant dark:bg-dark-surface-container-high dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant',
};

export const Badge: React.FC<{ tone?: Tone; children: React.ReactNode; className?: string }> = ({
  tone = 'slate',
  children,
  className = '',
}) => (
  <span
    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-label-md font-label border whitespace-nowrap ${TONE_MAP[tone]} ${className}`}
  >
    {children}
  </span>
);

export const RdvStatusBadge: React.FC<{ statut: StatutRendezVous }> = ({ statut }) => {
  switch (statut) {
    case 'PLANIFIE':
      return <Badge tone="violet">Planifié</Badge>;
    case 'ARRIVE':
      return <Badge tone="green">Arrivé</Badge>;
    case 'EN_CONSULTATION':
      return <Badge tone="violet">En consultation</Badge>;
    case 'TERMINE':
      return <Badge tone="slate">Terminé</Badge>;
    case 'ANNULE':
      return <Badge tone="red">Annulé</Badge>;
    case 'EN_RETARD':
      return <Badge tone="amber">En retard</Badge>;
  }
};

export const FactureStatusBadge: React.FC<{ statut: StatutFacture }> = ({ statut }) => {
  switch (statut) {
    case 'PAYEE':
      return <Badge tone="green">Payée</Badge>;
    case 'EN_ATTENTE':
      return <Badge tone="amber">En attente</Badge>;
    case 'EN_RETARD':
      return <Badge tone="red">En retard</Badge>;
  }
};

export const AbonnementStatusBadge: React.FC<{ statut: StatutAbonnement }> = ({ statut }) => {
  switch (statut) {
    case 'ESSAI':
      return <Badge tone="violet">Essai gratuit 30 j</Badge>;
    case 'ACTIF':
      return <Badge tone="green">Abonnement actif</Badge>;
    case 'EXPIRE':
      return <Badge tone="red">Expiré — Lecture seule</Badge>;
  }
};

export const SmsStatusBadge: React.FC<{ statut: StatutSms }> = ({ statut }) => {
  switch (statut) {
    case 'ENVOYE':
      return <Badge tone="green">Envoyé</Badge>;
    case 'NON_CONFIGURE':
      return <Badge tone="amber">Passerelle non configurée</Badge>;
    case 'EN_ATTENTE':
      return <Badge tone="slate">En attente</Badge>;
    case 'ECHEC':
      return <Badge tone="red">Échec</Badge>;
  }
};

export const DossierStatusBadge: React.FC<{ statut: StatutDossierCabinet }> = ({ statut }) => {
  switch (statut) {
    case 'SOUMIS':
      return <Badge tone="slate">Soumis</Badge>;
    case 'EN_VERIFICATION':
      return <Badge tone="violet">En vérification</Badge>;
    case 'DOCUMENTS_MANQUANTS':
      return <Badge tone="amber">Documents manquants</Badge>;
    case 'COMPLEMENT_DEMANDE':
      return <Badge tone="amber">Complément demandé</Badge>;
    case 'APPROUVE':
      return <Badge tone="green">Approuvé</Badge>;
    case 'REJETE':
      return <Badge tone="red">Rejeté</Badge>;
    case 'SUSPENDU':
      return <Badge tone="red">Suspendu</Badge>;
  }
};
