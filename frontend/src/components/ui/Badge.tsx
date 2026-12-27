import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BadgeCheck,
  Ban,
  CalendarClock,
  CheckCircle2,
  Clock,
  ClockAlert,
  FileText,
  XCircle,
} from 'lucide-react';
import {
  StatutAbonnement,
  StatutDossierCabinet,
  StatutFacture,
  StatutRendezVous,
  StatutSms,
} from '../../types/api';
import { Badge as ShadcnBadge, type ShadcnBadgeProps } from './shadcn/badge';
import { Spinner } from './shadcn/spinner';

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

const TONE_TO_VARIANT: Record<Tone, NonNullable<ShadcnBadgeProps['variant']>> = {
  green: 'success',
  success: 'success',
  violet: 'secondary',
  neutral: 'outline',
  slate: 'secondary',
  info: 'info',
  amber: 'warning',
  warning: 'warning',
  red: 'destructive',
  danger: 'destructive',
};

export const Badge: React.FC<{
  tone?: Tone;
  variant?: ShadcnBadgeProps['variant'];
  children: React.ReactNode;
  className?: string;
}> = ({ tone = 'slate', variant, children, className = '' }) => (
  <ShadcnBadge variant={variant ?? TONE_TO_VARIANT[tone]} className={className}>
    {children}
  </ShadcnBadge>
);

export const RdvStatusBadge: React.FC<{ statut: StatutRendezVous }> = ({ statut }) => {
  switch (statut) {
    case 'PLANIFIE':
      return (
        <ShadcnBadge variant="outline">
          <CalendarClock data-icon="inline-start" />
          Planifié
        </ShadcnBadge>
      );
    case 'ARRIVE':
      return (
        <ShadcnBadge variant="success">
          <BadgeCheck data-icon="inline-start" />
          Arrivé
        </ShadcnBadge>
      );
    case 'EN_CONSULTATION':
      return (
        <ShadcnBadge variant="info">
          <Spinner data-icon="inline-start" />
          En consultation
        </ShadcnBadge>
      );
    case 'TERMINE':
      return (
        <ShadcnBadge variant="secondary">
          <CheckCircle2 data-icon="inline-start" />
          Terminé
        </ShadcnBadge>
      );
    case 'ANNULE':
      return (
        <ShadcnBadge variant="destructive">
          <XCircle data-icon="inline-start" />
          Annulé
        </ShadcnBadge>
      );
    case 'EN_RETARD':
      return (
        <ShadcnBadge variant="warning">
          <ClockAlert data-icon="inline-start" />
          En retard
        </ShadcnBadge>
      );
  }
};

export const FactureStatusBadge: React.FC<{ statut: StatutFacture }> = ({ statut }) => {
  switch (statut) {
    case 'PAYEE':
      return (
        <ShadcnBadge variant="success">
          <BadgeCheck data-icon="inline-start" />
          Payée
        </ShadcnBadge>
      );
    case 'EN_ATTENTE':
      return (
        <ShadcnBadge variant="warning">
          <Spinner data-icon="inline-start" />
          En attente
        </ShadcnBadge>
      );
    case 'EN_RETARD':
      return (
        <ShadcnBadge variant="destructive">
          <AlertCircle data-icon="inline-start" />
          En retard
        </ShadcnBadge>
      );
  }
};

export const AbonnementStatusBadge: React.FC<{ statut: StatutAbonnement }> = ({ statut }) => {
  switch (statut) {
    case 'ESSAI':
      return (
        <ShadcnBadge variant="secondary">
          <Clock data-icon="inline-start" />
          Essai gratuit 30 j
        </ShadcnBadge>
      );
    case 'ACTIF':
      return (
        <ShadcnBadge variant="success">
          <BadgeCheck data-icon="inline-start" />
          Abonnement actif
        </ShadcnBadge>
      );
    case 'EXPIRE':
      return (
        <ShadcnBadge variant="destructive">
          <AlertTriangle data-icon="inline-start" />
          Expiré — Lecture seule
        </ShadcnBadge>
      );
  }
};

export const SmsStatusBadge: React.FC<{ statut: StatutSms }> = ({ statut }) => {
  switch (statut) {
    case 'ENVOYE':
      return (
        <ShadcnBadge variant="success">
          <BadgeCheck data-icon="inline-start" />
          Envoyé
        </ShadcnBadge>
      );
    case 'NON_CONFIGURE':
      return (
        <ShadcnBadge variant="warning">
          <AlertTriangle data-icon="inline-start" />
          Passerelle non configurée
        </ShadcnBadge>
      );
    case 'EN_ATTENTE':
      return (
        <ShadcnBadge variant="outline">
          <Spinner data-icon="inline-start" />
          En attente
        </ShadcnBadge>
      );
    case 'ECHEC':
      return (
        <ShadcnBadge variant="destructive">
          <XCircle data-icon="inline-start" />
          Échec
        </ShadcnBadge>
      );
  }
};

export const DossierStatusBadge: React.FC<{ statut: StatutDossierCabinet }> = ({ statut }) => {
  switch (statut) {
    case 'SOUMIS':
      return (
        <ShadcnBadge variant="outline">
          <FileText data-icon="inline-start" />
          Soumis
        </ShadcnBadge>
      );
    case 'EN_VERIFICATION':
      return (
        <ShadcnBadge variant="info">
          <Spinner data-icon="inline-start" />
          En vérification
        </ShadcnBadge>
      );
    case 'DOCUMENTS_MANQUANTS':
      return (
        <ShadcnBadge variant="warning">
          <AlertTriangle data-icon="inline-start" />
          Documents manquants
        </ShadcnBadge>
      );
    case 'COMPLEMENT_DEMANDE':
      return (
        <ShadcnBadge variant="warning">
          <AlertCircle data-icon="inline-start" />
          Complément demandé
        </ShadcnBadge>
      );
    case 'APPROUVE':
      return (
        <ShadcnBadge variant="success">
          <BadgeCheck data-icon="inline-start" />
          Approuvé
        </ShadcnBadge>
      );
    case 'REJETE':
      return (
        <ShadcnBadge variant="destructive">
          <XCircle data-icon="inline-start" />
          Rejeté
        </ShadcnBadge>
      );
    case 'SUSPENDU':
      return (
        <ShadcnBadge variant="destructive">
          <Ban data-icon="inline-start" />
          Suspendu
        </ShadcnBadge>
      );
  }
};
