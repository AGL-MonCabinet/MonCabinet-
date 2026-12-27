import React from 'react';
import { Banknote, CreditCard } from 'lucide-react';
import waveLogo from '../../assets/payment-wave.png';
import orangeMoneyLogo from '../../assets/payment-orange.svg';
import mtnMomoLogo from '../../assets/payment-mtn-momo.png';
import type { ModePaiement } from '../../types/api';

interface PaymentProviderIconProps {
  mode: ModePaiement | string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<PaymentProviderIconProps['size']>, string> = {
  sm: 'h-5 w-5',
  md: 'h-6 w-6',
  lg: 'h-8 w-8',
};

const ICON_CLASSES: Record<NonNullable<PaymentProviderIconProps['size']>, string> = {
  sm: 'h-3.5 w-3.5',
  md: 'h-4 w-4',
  lg: 'h-5 w-5',
};

function normalizeProvider(mode: string): 'WAVE' | 'ORANGE_MONEY' | 'MTN_MOMO' | 'ESPECES' | 'CARTE_BANCAIRE' {
  const key = mode.trim().toLowerCase();
  if (key.includes('wave')) return 'WAVE';
  if (key.includes('orange')) return 'ORANGE_MONEY';
  if (key.includes('mtn') || key.includes('momo')) return 'MTN_MOMO';
  if (key.includes('espece') || key.includes('espèce') || key.includes('cash')) return 'ESPECES';
  return 'CARTE_BANCAIRE';
}

export const PaymentProviderIcon: React.FC<PaymentProviderIconProps> = ({
  mode,
  size = 'md',
  className = '',
}) => {
  const provider = normalizeProvider(mode);
  const boxCls = SIZE_CLASSES[size];
  const iconCls = ICON_CLASSES[size];

  if (provider === 'WAVE') {
    return (
      <img
        src={waveLogo}
        alt="Wave"
        className={`${boxCls} shrink-0 rounded-md object-contain ${className}`}
      />
    );
  }

  if (provider === 'ORANGE_MONEY') {
    return (
      <img
        src={orangeMoneyLogo}
        alt="Orange Money"
        className={`${boxCls} shrink-0 rounded-md object-contain ${className}`}
      />
    );
  }

  if (provider === 'MTN_MOMO') {
    return (
      <img
        src={mtnMomoLogo}
        alt="MTN MoMo"
        className={`${boxCls} shrink-0 rounded-md object-contain ${className}`}
      />
    );
  }

  if (provider === 'ESPECES') {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center rounded-md bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 ${className}`}
        aria-hidden="true"
      >
        <Banknote className={iconCls} />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex ${boxCls} shrink-0 items-center justify-center rounded-md bg-slate-500/12 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300 ${className}`}
      aria-hidden="true"
    >
      <CreditCard className={iconCls} />
    </span>
  );
};
