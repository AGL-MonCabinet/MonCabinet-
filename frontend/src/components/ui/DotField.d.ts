import type { ComponentType, CSSProperties } from 'react';

export type DotPattern = 'grid' | 'hex' | 'spiral' | 'scatter';

export interface DotFieldProps {
  dotRadius?: number;
  dotSpacing?: number;
  pattern?: DotPattern;
  gradientFrom?: string;
  gradientTo?: string;
  gradientAngle?: number;
  cursorRadius?: number;
  bulgeStrength?: number;
  twist?: number;
  glowColor?: string;
  glowRadius?: number;
  glowIntensity?: number;
  baseOpacity?: number;
  waveAmplitude?: number;
  sparkle?: boolean;
  speed?: number;
  interactive?: boolean;
  holdToZoom?: boolean;
  intro?: boolean;
  lightMode?: boolean;
  opacity?: number;
  maxDevicePixelRatio?: number;
  className?: string;
  style?: CSSProperties;
}

declare const DotField: ComponentType<DotFieldProps>;

export default DotField;
