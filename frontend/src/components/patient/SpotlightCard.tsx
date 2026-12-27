import React, { useRef } from 'react';
import './SpotlightCard.css';

interface SpotlightCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
  spotlightBorder?: string;
}

/**
 * React Bits SpotlightCard (zero re-render CSS custom property implementation).
 * Illuminates both the card surface and its 1px border edge on fine-pointer hover.
 */
export const SpotlightCard: React.FC<SpotlightCardProps> = ({
  children,
  className = '',
  spotlightColor,
  spotlightBorder,
  onMouseMove,
  style,
  ...rest
}) => {
  const ref = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
      el.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
    }
    onMouseMove?.(e);
  };

  const mergedStyle = {
    ...style,
    ...(spotlightColor ? ({ '--spotlight-color': spotlightColor } as React.CSSProperties) : null),
    ...(spotlightBorder ? ({ '--spotlight-border': spotlightBorder } as React.CSSProperties) : null),
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      style={mergedStyle}
      className={`rb-spotlight-card ${className}`}
      {...rest}
    >
      <div className="rb-spotlight-card__content">{children}</div>
    </div>
  );
};
