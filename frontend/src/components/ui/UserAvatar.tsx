import React, { useEffect, useMemo, useState } from 'react';
import BoringAvatar from 'boring-avatars';
import {
  type AvatarVariant,
  getDefaultAvatarConfig,
  getPaletteById,
  normalizeAvatarKey,
  useAvatarStore,
} from '../../stores/avatarStore';

export type UserAvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | number;

export interface UserAvatarProps {
  /** Stable identifier used as generation seed (preferred). */
  id?: string | number | null;
  /** Display name (used as fallback seed, alt text, and initials fallback). */
  name?: string;
  /** Real uploaded profile photo URL. When present and valid, it is always preserved. */
  src?: string | null;
  /** Override abstract geometric style. */
  variant?: AvatarVariant;
  /** Override palette colors. */
  colors?: string[];
  /** Avatar diameter preset or explicit pixel value. */
  size?: UserAvatarSize;
  /** Optional background color for the initials fallback. */
  color?: string;
  /** Whether to apply saved user customization from useAvatarStore (default: true). */
  usePreference?: boolean;
  className?: string;
}

const SIZE_PX: Record<Exclude<UserAvatarSize, number>, number> = {
  xs: 24,
  sm: 32,
  md: 36,
  lg: 44,
  xl: 64,
};

const SIZE_TEXT: Record<Exclude<UserAvatarSize, number>, string> = {
  xs: 'text-[10px]',
  sm: 'text-xs',
  md: 'text-xs',
  lg: 'text-sm',
  xl: 'text-lg',
};

function getInitials(name?: string): string {
  if (!name) return 'MC';
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'MC'
  );
}

const UserAvatarComponent: React.FC<UserAvatarProps> = ({
  id,
  name = '',
  src,
  variant,
  colors,
  size = 'md',
  color,
  usePreference = true,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  const primaryKey = useMemo(
    () => normalizeAvatarKey(id ?? name),
    [id, name]
  );
  const nameKey = useMemo(() => normalizeAvatarKey(name), [name]);

  const savedPref = useAvatarStore((state) => {
    if (!usePreference) return undefined;
    return (primaryKey && state.preferences[primaryKey]) || (nameKey && state.preferences[nameKey]) || undefined;
  });

  const savedPhoto = useAvatarStore((state) => {
    if (!usePreference) return undefined;
    const photos = state.photos ?? {};
    return (primaryKey && photos[primaryKey]) || (nameKey && photos[nameKey]) || undefined;
  });

  const effectiveSrc = src ?? savedPhoto;

  useEffect(() => {
    setImgFailed(false);
  }, [effectiveSrc]);

  const px = typeof size === 'number' ? size : SIZE_PX[size];
  const textCls = typeof size === 'number' ? 'text-xs' : SIZE_TEXT[size];

  const fallbackConfig = useMemo(
    () => getDefaultAvatarConfig(primaryKey || name || 'moncabinet'),
    [primaryKey, name]
  );

  const rawSeed = savedPref?.seed || primaryKey || nameKey;
  const effectiveSeed = rawSeed;
  const effectiveVariant: AvatarVariant = variant ?? savedPref?.variant ?? fallbackConfig.variant;
  const effectiveColors = colors ?? getPaletteById(savedPref?.paletteId ?? fallbackConfig.paletteId).colors;

  const wrapperCls = `inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full ring-1 ring-inset ring-black/5 dark:ring-white/10 ${className}`;

  if (effectiveSrc && !imgFailed) {
    return (
      <span className={wrapperCls} style={{ width: px, height: px }}>
        <img
          src={effectiveSrc}
          alt={name || 'Avatar utilisateur'}
          width={px}
          height={px}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      </span>
    );
  }

  if (!effectiveSeed) {
    return (
      <span
        className={`${wrapperCls} font-semibold text-white ${textCls}`}
        style={{ width: px, height: px, backgroundColor: color || '#1B787B' }}
        aria-label={name || 'Avatar'}
      >
        {getInitials(name)}
      </span>
    );
  }

  return (
    <span
      className={wrapperCls}
      style={{ width: px, height: px }}
      role="img"
      aria-label={name ? `Avatar de ${name}` : 'Avatar'}
    >
      <BoringAvatar
        size={px}
        name={effectiveSeed}
        variant={effectiveVariant}
        colors={effectiveColors}
      />
    </span>
  );
};

export const UserAvatar = React.memo(UserAvatarComponent);
UserAvatar.displayName = 'UserAvatar';
