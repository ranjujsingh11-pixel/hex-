export type AnimationStyle = 'stretch' | 'fade-up' | 'zoom-pop' | 'slide-left' | 'none';
export type AnimationBounce = 'gentle' | 'springy' | 'bouncy';
export type GlassLevel = 'off' | 'subtle' | 'frosted' | 'deep';
export type RadiusScale = 'sharp' | 'classic' | 'rounded' | 'pill';

export interface ThemeColors {
  surface: string;
  surfaceCard: string;
  accent: string;
  secondary: string;
  coral: string;
  text: string;
}

export interface ThemeDesign {
  radiusScale: RadiusScale;
  glassLevel: GlassLevel;
  showSnowfall: boolean;
  showSnowbanks: boolean;
  ambientGlow: boolean;
}

export interface ThemeMotion {
  entranceStyle: AnimationStyle;
  speedMultiplier: number;
  bounce: AnimationBounce;
  snowSpeed: number;
}

export interface ThemeConfig {
  presetId: string;
  colors: ThemeColors;
  design: ThemeDesign;
  motion: ThemeMotion;
}

export interface ThemePreset {
  id: string;
  name: string;
  colors: ThemeColors;
}
