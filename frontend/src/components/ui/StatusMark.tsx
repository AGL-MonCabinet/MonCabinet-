import type { CSSProperties, FC } from 'react';
import './StatusMark.css';

export type StatusMarkStatus = 'pending' | 'running' | 'done' | 'failed' | 'cancelled';

type StatusMarkProps = {
  status?: StatusMarkStatus;
  progress?: number;
  indeterminate?: boolean;
  label?: string;
  color?: string;
  doneColor?: string;
  errorColor?: string;
  size?: number;
  strokeWidth?: number;
  spinDuration?: number;
  arcLength?: number;
  className?: string;
};

const STATUS_LABELS: Record<StatusMarkStatus, string> = {
  pending: 'En attente',
  running: 'Chargement en cours',
  done: 'Terminé',
  failed: 'Échec du chargement',
  cancelled: 'Annulé',
};

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

const StatusMark: FC<StatusMarkProps> = ({
  status = 'pending',
  progress,
  indeterminate = false,
  label,
  color = 'currentColor',
  doneColor = '#22c55e',
  errorColor = '#ef4444',
  size = 20,
  strokeWidth = 2,
  spinDuration = 1100,
  arcLength = 0.68,
  className = '',
}) => {
  const radius = 10 - strokeWidth / 2;
  const circumference = 2 * Math.PI * radius;
  const numericProgress = typeof progress === 'number' && Number.isFinite(progress) ? progress : undefined;
  const hasProgress = status === 'running' && numericProgress !== undefined;
  const isIndeterminate = status === 'running' && (indeterminate || !hasProgress);
  const normalizedProgress = hasProgress && numericProgress !== undefined ? clamp01(numericProgress) : 1;
  const dashArray = isIndeterminate
    ? `${circumference * clamp01(arcLength)} ${circumference}`
    : `${circumference * normalizedProgress} ${circumference * (1 - normalizedProgress)}`;
  const spoken = `${STATUS_LABELS[status]}${hasProgress ? `, ${Math.round(normalizedProgress * 100)} %` : ''}${
    label ? ` : ${label}` : ''
  }`;
  const colorValue = status === 'done' ? doneColor : status === 'failed' || status === 'cancelled' ? errorColor : color;
  const style: CSSProperties & { '--sm-size': string } = {
    color: colorValue,
    '--sm-size': `${size}px`,
  };

  return (
    <span
      role={status === 'running' ? 'status' : 'img'}
      aria-label={spoken}
      className={`status-mark${className ? ` ${className}` : ''}`}
      data-status={status}
      data-indeterminate={isIndeterminate ? '' : undefined}
      style={style}
    >
      <svg
        className={`status-mark__glyph${isIndeterminate ? ' status-mark__glyph--spinning' : ''}`}
        viewBox="0 0 24 24"
        width={size}
        height={size}
        aria-hidden="true"
        style={isIndeterminate ? { animationDuration: `${spinDuration}ms` } : undefined}
      >
        <circle
          className="status-mark__track"
          cx="12"
          cy="12"
          r={radius}
          strokeWidth={strokeWidth}
          fillOpacity="0.08"
          transform="rotate(-90 12 12)"
        />
        <circle
          className="status-mark__ring"
          cx="12"
          cy="12"
          r={radius}
          strokeWidth={strokeWidth}
          strokeDasharray={dashArray}
          transform="rotate(-90 12 12)"
        />
        <path className="status-mark__check" d="M7.5 12.25 10.5 15.25 16.75 8.75" strokeWidth={strokeWidth} />
        <path className="status-mark__cross" d="M8.5 8.5 15.5 15.5M15.5 8.5 8.5 15.5" strokeWidth={strokeWidth} />
      </svg>
      {label ? <span className="status-mark__label">{label}</span> : null}
    </span>
  );
};

export default StatusMark;
