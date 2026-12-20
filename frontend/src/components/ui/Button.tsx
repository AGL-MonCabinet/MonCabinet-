import React from 'react';
import { Loader2 } from 'lucide-react';

type Variant = 'primary' | 'secondary' | 'tertiary' | 'danger' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    'bg-brand text-white hover:bg-brand-hover dark:text-dark-on-primary dark:hover:bg-dark-primary shadow-subtle focus-visible:ring-2 focus-visible:ring-brand/40',
  secondary:
    'bg-accent-soft text-accent hover:opacity-90 border border-brand/15 focus-visible:ring-2 focus-visible:ring-brand/30',
  tertiary:
    'bg-surface-card text-ink-primary border border-surface-border hover:bg-surface-bg focus-visible:ring-2 focus-visible:ring-brand/30',
  danger:
    'bg-error text-white hover:bg-error/90 shadow-subtle focus-visible:ring-2 focus-visible:ring-error/40',
  ghost:
    'bg-transparent text-ink-secondary hover:bg-surface-bg hover:text-ink-primary',
};

const SIZE_CLASSES: Record<Size, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-lg',
  lg: 'h-11 px-5 text-sm gap-2 rounded-lg',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', loading, icon, children, className = '', disabled, ...rest }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={`inline-flex items-center justify-center font-medium transition-colors duration-150 disabled:opacity-55 disabled:cursor-not-allowed whitespace-nowrap ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
        {...rest}
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : icon}
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';
