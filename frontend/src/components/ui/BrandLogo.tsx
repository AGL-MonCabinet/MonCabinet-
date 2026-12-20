import React, { useState } from 'react';
import { Link } from 'react-router-dom';

interface BrandLogoProps {
  to?: string;
  compact?: boolean;
  badge?: string;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ to = '/', compact = false, badge, className = '' }) => {
  const [imgError, setImgError] = useState(false);

  const inner = (
    <div className={`flex items-center gap-2.5 shrink-0 ${className}`}>
      {!imgError ? (
        compact ? (
          <img
            src="/logo-moncabinet-mark.png"
            alt="MonCabinet"
            className="h-8 w-8 object-contain"
            onError={() => setImgError(true)}
          />
        ) : (
          <>
            <img
              src="/logo-moncabinet.png"
              alt="MonCabinet"
              className="h-8 w-auto object-contain dark:hidden"
              onError={() => setImgError(true)}
            />
            <img
              src="/logo-moncabinet-dark.png"
              alt="MonCabinet"
              className="hidden h-8 w-auto object-contain dark:block"
              onError={() => setImgError(true)}
            />
          </>
        )
      ) : (
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-light-primary dark:bg-dark-primary flex items-center justify-center text-white font-headline font-bold text-sm shadow-subtle">
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 5v14M5 12h14" strokeLinecap="round" />
            </svg>
          </div>
          {!compact && (
            <span className="font-headline font-bold text-lg tracking-tight text-light-on-surface dark:text-dark-on-surface">
              mon<span className="text-light-primary dark:text-dark-primary">cabinet</span>
              <span className="text-amber-500">.</span>
            </span>
          )}
        </div>
      )}
      {!compact && badge && (
        <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container font-label text-label-sm">
          {badge}
        </span>
      )}
    </div>
  );

  return to ? (
    <Link to={to} className="inline-flex items-center focus:outline-none">
      {inner}
    </Link>
  ) : (
    inner
  );
};
