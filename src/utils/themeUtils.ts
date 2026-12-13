import type {
  AnimationBounce,
  GlassLevel,
  RadiusScale,
  ThemeConfig,
  ThemePreset,
} from '../types/theme';

const STORAGE_KEY = 'spendsense_theme_v1';

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'winter-lavender',
    name: 'Winter Lavender',
    colors: {
      surface: '#08080D',
      surfaceCard: '#191923',
      accent: '#C8B5FF',
      secondary: '#E3E1EF',
      coral: '#A5A5B5',
      text: '#FFFFFF',
    },
  },
  {
    id: 'neon-cyber',
    name: 'Neon Cyber',
    colors: {
      surface: '#070B0E',
      surfaceCard: '#111820',
      accent: '#C1FF72',
      secondary: '#72F2EB',
      coral: '#FF7A85',
      text: '#F8FAFC',
    },
  },
  {
    id: 'arctic-ice',
    name: 'Arctic Ice',
    colors: {
      surface: '#060D14',
      surfaceCard: '#0F1C2A',
      accent: '#67E8F9',
      secondary: '#E0F2FE',
      coral: '#94A3B8',
      text: '#F0F9FF',
    },
  },
  {
    id: 'rose-dusk',
    name: 'Rose Dusk',
    colors: {
      surface: '#0D080B',
      surfaceCard: '#1B1117',
      accent: '#FDA4AF',
      secondary: '#FCE7F3',
      coral: '#C08497',
      text: '#FFF1F2',
    },
  },
  {
    id: 'emerald-mint',
    name: 'Emerald Mint',
    colors: {
      surface: '#060D0B',
      surfaceCard: '#0F1D18',
      accent: '#6EE7B7',
      secondary: '#D1FAE5',
      coral: '#86A89B',
      text: '#ECFDF5',
    },
  },
  {
    id: 'solar-amber',
    name: 'Solar Amber',
    colors: {
      surface: '#0D0A06',
      surfaceCard: '#1C150D',
      accent: '#FCD34D',
      secondary: '#FEF3C7',
      coral: '#B8A27A',
      text: '#FFFBEB',
    },
  },
];

export const DEFAULT_THEME: ThemeConfig = {
  presetId: 'winter-lavender',
  colors: { ...THEME_PRESETS[0].colors },
  design: {
    radiusScale: 'rounded',
    glassLevel: 'frosted',
    showSnowfall: true,
    showSnowbanks: true,
    ambientGlow: true,
  },
  motion: {
    entranceStyle: 'stretch',
    speedMultiplier: 1,
    bounce: 'springy',
    snowSpeed: 1,
  },
};

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function normalizeHex(hex: string, fallback: string): string {
  const clean = hex.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(clean)) return clean;
  if (/^#[0-9A-Fa-f]{3}$/.test(clean)) {
    const r = clean[1];
    const g = clean[2];
    const b = clean[3];
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return fallback;
}

function hexToRgb(hex: string): [number, number, number] {
  const valid = normalizeHex(hex, '#000000');
  return [
    parseInt(valid.slice(1, 3), 16),
    parseInt(valid.slice(3, 5), 16),
    parseInt(valid.slice(5, 7), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [clampByte(r), clampByte(g), clampByte(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function mixHex(hexA: string, hexB: string, weightB: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const w = Math.max(0, Math.min(1, weightB));
  return rgbToHex(r1 + (r2 - r1) * w, g1 + (g2 - g1) * w, b1 + (b2 - b1) * w);
}

function getRelativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function pickContrastText(bgHex: string): string {
  return getRelativeLuminance(bgHex) > 0.36 ? '#0B0B12' : '#FFFFFF';
}

const RADIUS_VALUES: Record<
  RadiusScale,
  { sm: string; def: string; md: string; lg: string; xl: string }
> = {
  sharp: { sm: '4px', def: '6px', md: '8px', lg: '10px', xl: '12px' },
  classic: { sm: '6px', def: '10px', md: '12px', lg: '16px', xl: '18px' },
  rounded: { sm: '8px', def: '12px', md: '16px', lg: '20px', xl: '24px' },
  pill: { sm: '12px', def: '18px', md: '22px', lg: '28px', xl: '32px' },
};

const GLASS_VALUES: Record<GlassLevel, { blur: string; cardAlpha: number; navAlpha: number }> = {
  off: { blur: '0px', cardAlpha: 0.96, navAlpha: 0.96 },
  subtle: { blur: '10px', cardAlpha: 0.76, navAlpha: 0.86 },
  frosted: { blur: '18px', cardAlpha: 0.58, navAlpha: 0.78 },
  deep: { blur: '28px', cardAlpha: 0.42, navAlpha: 0.66 },
};

const BOUNCE_EASINGS: Record<AnimationBounce, string> = {
  gentle: 'cubic-bezier(0.25, 0.8, 0.25, 1)',
  springy: 'cubic-bezier(0.22, 1, 0.36, 1)',
  bouncy: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
};

export function loadSavedTheme(): ThemeConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_THEME;
    const parsed = JSON.parse(raw) as Partial<ThemeConfig>;
    return {
      presetId: typeof parsed.presetId === 'string' ? parsed.presetId : DEFAULT_THEME.presetId,
      colors: {
        ...DEFAULT_THEME.colors,
        ...(parsed.colors || {}),
      },
      design: {
        ...DEFAULT_THEME.design,
        ...(parsed.design || {}),
      },
      motion: {
        ...DEFAULT_THEME.motion,
        ...(parsed.motion || {}),
      },
    };
  } catch {
    return DEFAULT_THEME;
  }
}

export function saveTheme(theme: ThemeConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(theme));
  } catch {
    // Ignore storage quota errors
  }
}

export function applyThemeToDocument(theme: ThemeConfig): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const s = root.style;

  const surface = normalizeHex(theme.colors.surface, DEFAULT_THEME.colors.surface);
  const surfaceCard = normalizeHex(theme.colors.surfaceCard, DEFAULT_THEME.colors.surfaceCard);
  const accent = normalizeHex(theme.colors.accent, DEFAULT_THEME.colors.accent);
  const secondary = normalizeHex(theme.colors.secondary, DEFAULT_THEME.colors.secondary);
  const coral = normalizeHex(theme.colors.coral, DEFAULT_THEME.colors.coral);
  const text = normalizeHex(theme.colors.text, DEFAULT_THEME.colors.text);

  const surfaceSecondary = mixHex(surface, surfaceCard, 0.52);
  const surfaceElevated = mixHex(surfaceCard, text, 0.08);
  const outline = mixHex(surfaceCard, text, 0.16);
  const outlineSubtle = mixHex(surfaceCard, text, 0.09);
  const textSecondary = mixHex(text, surface, 0.36);

  const accentContainer = mixHex(surfaceCard, accent, 0.24);
  const onAccentContainer = mixHex(accent, text, 0.45);
  const secondaryContainer = mixHex(surfaceCard, secondary, 0.16);
  const onSecondaryContainer = mixHex(secondary, text, 0.35);
  const coralContainer = mixHex(surfaceCard, coral, 0.18);
  const onCoralContainer = mixHex(coral, text, 0.4);

  // Palette CSS custom properties (used by Tailwind v4 @theme utilities)
  s.setProperty('--color-surface', surface);
  s.setProperty('--color-surface-secondary', surfaceSecondary);
  s.setProperty('--color-surface-card', surfaceCard);
  s.setProperty('--color-surface-elevated', surfaceElevated);
  s.setProperty('--color-on-surface', text);
  s.setProperty('--color-on-surface-secondary', textSecondary);
  s.setProperty('--color-outline', outline);
  s.setProperty('--color-outline-subtle', outlineSubtle);

  s.setProperty('--color-neon-lime', accent);
  s.setProperty('--color-on-neon-lime', pickContrastText(accent));
  s.setProperty('--color-neon-lime-container', accentContainer);
  s.setProperty('--color-on-neon-lime-container', onAccentContainer);

  s.setProperty('--color-soft-lavender', secondary);
  s.setProperty('--color-on-soft-lavender', pickContrastText(secondary));
  s.setProperty('--color-soft-lavender-container', secondaryContainer);
  s.setProperty('--color-on-soft-lavender-container', onSecondaryContainer);

  s.setProperty('--color-coral', coral);
  s.setProperty('--color-on-coral', pickContrastText(coral));
  s.setProperty('--color-coral-container', coralContainer);
  s.setProperty('--color-on-coral-container', onCoralContainer);

  s.setProperty('--color-cyan', secondary);
  s.setProperty('--color-on-cyan', pickContrastText(secondary));
  s.setProperty('--color-cyan-container', secondaryContainer);
  s.setProperty('--color-on-cyan-container', onSecondaryContainer);

  // Derived RGB helpers for glassmorphism & ambient glow
  const [ar, ag, ab] = hexToRgb(accent);
  const [sr, sg, sb] = hexToRgb(surface);
  const [cr, cg, cb] = hexToRgb(surfaceCard);
  const [er, eg, eb] = hexToRgb(surfaceElevated);
  const [ssr, ssg, ssb] = hexToRgb(surfaceSecondary);

  s.setProperty('--theme-accent-rgb', `${ar}, ${ag}, ${ab}`);
  s.setProperty('--theme-surface-rgb', `${sr}, ${sg}, ${sb}`);
  s.setProperty('--theme-card-rgb', `${cr}, ${cg}, ${cb}`);
  s.setProperty('--theme-elevated-rgb', `${er}, ${eg}, ${eb}`);
  s.setProperty('--theme-surface-sec-rgb', `${ssr}, ${ssg}, ${ssb}`);
  s.setProperty('--theme-glow-opacity', theme.design.ambientGlow ? '1' : '0');

  // Radius scale
  const rad = RADIUS_VALUES[theme.design.radiusScale] || RADIUS_VALUES.rounded;
  s.setProperty('--radius-sm', rad.sm);
  s.setProperty('--radius-DEFAULT', rad.def);
  s.setProperty('--radius-md', rad.md);
  s.setProperty('--radius-lg', rad.lg);
  s.setProperty('--radius-xl', rad.xl);

  // Glassmorphism blur & transparency
  const glass = GLASS_VALUES[theme.design.glassLevel] || GLASS_VALUES.frosted;
  s.setProperty('--theme-blur', glass.blur);
  s.setProperty('--theme-card-alpha', String(glass.cardAlpha));
  s.setProperty('--theme-nav-alpha', String(glass.navAlpha));

  // Animation & motion settings
  const speed = Math.max(0, theme.motion.speedMultiplier);
  s.setProperty('--theme-anim-duration', `${Math.round(480 * speed)}ms`);
  s.setProperty('--theme-bar-duration', `${Math.round(750 * speed)}ms`);
  s.setProperty('--theme-pie-duration', `${Math.round(550 * speed)}ms`);
  s.setProperty('--theme-curve-duration', `${Math.round(850 * speed)}ms`);
  s.setProperty('--theme-ease', BOUNCE_EASINGS[theme.motion.bounce] || BOUNCE_EASINGS.springy);
  s.setProperty('--theme-snow-speed', String(theme.motion.snowSpeed || 1));

  root.setAttribute('data-entrance', theme.motion.entranceStyle);
  root.setAttribute('data-motion-disabled', speed === 0 || theme.motion.entranceStyle === 'none' ? 'true' : 'false');
}
