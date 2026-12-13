import { useState } from 'react';
import type {
  AnimationBounce,
  AnimationStyle,
  GlassLevel,
  RadiusScale,
  ThemeColors,
  ThemeConfig,
} from '../types/theme';
import { THEME_PRESETS } from '../utils/themeUtils';

interface ThemeCustomizerModalProps {
  open: boolean;
  theme: ThemeConfig;
  onChangeTheme: (next: ThemeConfig, replay?: boolean) => void;
  onResetTheme: () => void;
  onReplayAnimations: () => void;
  onReplaySplash?: () => void;
  onClose: () => void;
}

type CustomizerTab = 'colors' | 'design' | 'motion';

const COLOR_FIELDS: Array<{ key: keyof ThemeColors; label: string }> = [
  { key: 'accent', label: 'Primary Accent' },
  { key: 'secondary', label: 'Secondary' },
  { key: 'coral', label: 'Expense / Muted' },
  { key: 'surface', label: 'Background' },
  { key: 'surfaceCard', label: 'Card Surface' },
  { key: 'text', label: 'Text Color' },
];

const RADIUS_OPTIONS: Array<{ id: RadiusScale; label: string }> = [
  { id: 'sharp', label: 'Sharp' },
  { id: 'classic', label: 'Classic' },
  { id: 'rounded', label: 'Rounded' },
  { id: 'pill', label: 'Soft' },
];

const GLASS_OPTIONS: Array<{ id: GlassLevel; label: string }> = [
  { id: 'off', label: 'Solid' },
  { id: 'subtle', label: 'Subtle' },
  { id: 'frosted', label: 'Frosted' },
  { id: 'deep', label: 'Deep' },
];

const ENTRANCE_OPTIONS: Array<{ id: AnimationStyle; label: string }> = [
  { id: 'stretch', label: 'Stretch' },
  { id: 'fade-up', label: 'Fade Up' },
  { id: 'zoom-pop', label: 'Zoom Pop' },
  { id: 'slide-left', label: 'Slide In' },
  { id: 'none', label: 'Off' },
];

const SPEED_OPTIONS: Array<{ value: number; label: string }> = [
  { value: 0.6, label: 'Snappy' },
  { value: 1, label: 'Normal' },
  { value: 1.5, label: 'Slow' },
  { value: 0, label: 'Instant' },
];

const BOUNCE_OPTIONS: Array<{ id: AnimationBounce; label: string }> = [
  { id: 'gentle', label: 'Gentle' },
  { id: 'springy', label: 'Springy' },
  { id: 'bouncy', label: 'Bouncy' },
];

const SNOW_SPEED_OPTIONS: Array<{ value: number; label: string }> = [
  { value: 0.6, label: 'Calm' },
  { value: 1, label: 'Normal' },
  { value: 1.8, label: 'Blizzard' },
];

export function ThemeCustomizerModal({
  open,
  theme,
  onChangeTheme,
  onResetTheme,
  onReplayAnimations,
  onReplaySplash,
  onClose,
}: ThemeCustomizerModalProps) {
  const [tab, setTab] = useState<CustomizerTab>('colors');

  if (!open) return null;

  const updateColor = (key: keyof ThemeColors, value: string) => {
    onChangeTheme({
      ...theme,
      presetId: 'custom',
      colors: {
        ...theme.colors,
        [key]: value,
      },
    });
  };

  const selectPreset = (presetId: string) => {
    const found = THEME_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    onChangeTheme({
      ...theme,
      presetId: found.id,
      colors: { ...found.colors },
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-surface/75 backdrop-blur-sm flex items-end justify-center p-gutter-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Customize Appearance and Motion"
        className="w-full max-w-md max-h-[82vh] overflow-y-auto bg-surface-card border border-outline rounded-xl p-gutter-xl flex flex-col gap-gutter-lg glass-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-gutter-sm">
          <div className="flex flex-col">
            <span className="font-label text-label-sm text-neon-lime uppercase tracking-wider">
              Studio
            </span>
            <h2 className="font-headline text-headline-md text-on-surface">
              Theme &amp; Motion
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close customizer"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-surface-elevated text-on-surface-secondary hover:text-on-surface flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md">close</span>
          </button>
        </div>

        {/* Section Switcher */}
        <div className="grid grid-cols-3 gap-gutter-xs p-1 rounded-full bg-surface-secondary border border-outline-subtle">
          {(
            [
              { id: 'colors', label: 'Colors', icon: 'palette' },
              { id: 'design', label: 'Design', icon: 'layers' },
              { id: 'motion', label: 'Motion', icon: 'animation' },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`py-gutter-xs px-gutter-sm rounded-full font-label text-label-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-neon-lime text-on-neon-lime'
                    : 'text-on-surface-secondary hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-title-sm">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* COLORS TAB */}
        {tab === 'colors' && (
          <div className="flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm">
              <span className="font-label text-label-sm text-on-surface-secondary uppercase tracking-wider">
                Color Presets
              </span>
              <div className="grid grid-cols-2 gap-gutter-sm">
                {THEME_PRESETS.map((preset) => {
                  const active = theme.presetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => selectPreset(preset.id)}
                      className={`p-gutter-sm rounded-md border text-left flex items-center justify-between gap-gutter-sm cursor-pointer transition-colors ${
                        active
                          ? 'bg-neon-lime-container border-neon-lime text-on-surface'
                          : 'bg-surface-secondary border-outline-subtle text-on-surface-secondary hover:text-on-surface'
                      }`}
                    >
                      <span className="font-label text-label-sm truncate">{preset.name}</span>
                      <span className="flex items-center -space-x-1 shrink-0">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/30"
                          style={{ backgroundColor: preset.colors.surface }}
                        />
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/30"
                          style={{ backgroundColor: preset.colors.accent }}
                        />
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/30"
                          style={{ backgroundColor: preset.colors.secondary }}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <span className="font-label text-label-sm text-on-surface-secondary uppercase tracking-wider">
                Custom Palette
              </span>
              <div className="grid grid-cols-2 gap-gutter-sm">
                {COLOR_FIELDS.map((field) => {
                  const val = theme.colors[field.key];
                  return (
                    <label
                      key={field.key}
                      className="p-gutter-sm rounded-md bg-surface-secondary border border-outline-subtle flex items-center justify-between gap-gutter-sm cursor-pointer hover:border-outline transition-colors"
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="font-body text-body-sm text-on-surface truncate">
                          {field.label}
                        </span>
                        <span className="font-mono text-mono-sm text-on-surface-secondary uppercase">
                          {val}
                        </span>
                      </div>
                      <input
                        type="color"
                        value={val}
                        aria-label={field.label}
                        onChange={(e) => updateColor(field.key, e.target.value)}
                        className="w-8 h-8 rounded-full border border-outline bg-transparent cursor-pointer shrink-0 p-0"
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* DESIGN TAB */}
        {tab === 'design' && (
          <div className="flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm">
              <span className="font-label text-label-sm text-on-surface-secondary uppercase tracking-wider">
                Card Corner Style
              </span>
              <div className="grid grid-cols-4 gap-gutter-xs">
                {RADIUS_OPTIONS.map((opt) => {
                  const active = theme.design.radiusScale === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onChangeTheme({
                          ...theme,
                          design: { ...theme.design, radiusScale: opt.id },
                        })
                      }
                      className={`py-gutter-sm rounded-md font-label text-label-sm border cursor-pointer transition-colors ${
                        active
                          ? 'bg-neon-lime text-on-neon-lime border-neon-lime'
                          : 'bg-surface-secondary text-on-surface-secondary border-outline-subtle hover:text-on-surface'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <span className="font-label text-label-sm text-on-surface-secondary uppercase tracking-wider">
                Glass Frosted Blur
              </span>
              <div className="grid grid-cols-4 gap-gutter-xs">
                {GLASS_OPTIONS.map((opt) => {
                  const active = theme.design.glassLevel === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onChangeTheme({
                          ...theme,
                          design: { ...theme.design, glassLevel: opt.id },
                        })
                      }
                      className={`py-gutter-sm rounded-md font-label text-label-sm border cursor-pointer transition-colors ${
                        active
                          ? 'bg-neon-lime text-on-neon-lime border-neon-lime'
                          : 'bg-surface-secondary text-on-surface-secondary border-outline-subtle hover:text-on-surface'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <span className="font-label text-label-sm text-on-surface-secondary uppercase tracking-wider">
                Visual Effects
              </span>
              <div className="flex flex-col gap-gutter-xs">
                {[
                  {
                    key: 'ambientGlow' as const,
                    label: 'Ambient Accent Glow',
                    val: theme.design.ambientGlow,
                  },
                  {
                    key: 'showSnowfall' as const,
                    label: 'Snowfall & Santa Overlay',
                    val: theme.design.showSnowfall,
                  },
                  {
                    key: 'showSnowbanks' as const,
                    label: 'Snowbank Card & Nav Caps',
                    val: theme.design.showSnowbanks,
                  },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() =>
                      onChangeTheme({
                        ...theme,
                        design: { ...theme.design, [item.key]: !item.val },
                      })
                    }
                    className="w-full p-gutter-md rounded-md bg-surface-secondary border border-outline-subtle flex items-center justify-between cursor-pointer hover:border-outline transition-colors"
                  >
                    <span className="font-body text-body-md text-on-surface">{item.label}</span>
                    <span
                      className={`px-gutter-md py-0.5 rounded-full font-label text-label-sm ${
                        item.val
                          ? 'bg-neon-lime text-on-neon-lime'
                          : 'bg-surface-elevated text-on-surface-secondary'
                      }`}
                    >
                      {item.val ? 'On' : 'Off'}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* MOTION TAB */}
        {tab === 'motion' && (
          <div className="flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm">
              <span className="font-label text-label-sm text-on-surface-secondary uppercase tracking-wider">
                Entrance Effect
              </span>
              <div className="grid grid-cols-3 gap-gutter-xs">
                {ENTRANCE_OPTIONS.map((opt) => {
                  const active = theme.motion.entranceStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onChangeTheme(
                          {
                            ...theme,
                            motion: { ...theme.motion, entranceStyle: opt.id },
                          },
                          true
                        )
                      }
                      className={`py-gutter-sm px-gutter-xs rounded-md font-label text-label-sm border cursor-pointer transition-colors ${
                        active
                          ? 'bg-neon-lime text-on-neon-lime border-neon-lime'
                          : 'bg-surface-secondary text-on-surface-secondary border-outline-subtle hover:text-on-surface'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <span className="font-label text-label-sm text-on-surface-secondary uppercase tracking-wider">
                Animation Speed
              </span>
              <div className="grid grid-cols-4 gap-gutter-xs">
                {SPEED_OPTIONS.map((opt) => {
                  const active = theme.motion.speedMultiplier === opt.value;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() =>
                        onChangeTheme(
                          {
                            ...theme,
                            motion: { ...theme.motion, speedMultiplier: opt.value },
                          },
                          true
                        )
                      }
                      className={`py-gutter-sm rounded-md font-label text-label-sm border cursor-pointer transition-colors ${
                        active
                          ? 'bg-neon-lime text-on-neon-lime border-neon-lime'
                          : 'bg-surface-secondary text-on-surface-secondary border-outline-subtle hover:text-on-surface'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <span className="font-label text-label-sm text-on-surface-secondary uppercase tracking-wider">
                Elasticity Curve
              </span>
              <div className="grid grid-cols-3 gap-gutter-xs">
                {BOUNCE_OPTIONS.map((opt) => {
                  const active = theme.motion.bounce === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onChangeTheme(
                          {
                            ...theme,
                            motion: { ...theme.motion, bounce: opt.id },
                          },
                          true
                        )
                      }
                      className={`py-gutter-sm rounded-md font-label text-label-sm border cursor-pointer transition-colors ${
                        active
                          ? 'bg-neon-lime text-on-neon-lime border-neon-lime'
                          : 'bg-surface-secondary text-on-surface-secondary border-outline-subtle hover:text-on-surface'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {theme.design.showSnowfall && (
              <div className="flex flex-col gap-gutter-sm">
                <span className="font-label text-label-sm text-on-surface-secondary uppercase tracking-wider">
                  Snowfall Pace
                </span>
                <div className="grid grid-cols-3 gap-gutter-xs">
                  {SNOW_SPEED_OPTIONS.map((opt) => {
                    const active = theme.motion.snowSpeed === opt.value;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() =>
                          onChangeTheme({
                            ...theme,
                            motion: { ...theme.motion, snowSpeed: opt.value },
                          })
                        }
                        className={`py-gutter-sm rounded-md font-label text-label-sm border cursor-pointer transition-colors ${
                          active
                            ? 'bg-neon-lime text-on-neon-lime border-neon-lime'
                            : 'bg-surface-secondary text-on-surface-secondary border-outline-subtle hover:text-on-surface'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-gutter-xs">
              <button
                type="button"
                onClick={onReplayAnimations}
                className="w-full py-gutter-sm rounded-full bg-neon-lime-container text-on-neon-lime-container font-label text-label-sm flex items-center justify-center gap-gutter-xs cursor-pointer hover:opacity-90 transition-opacity"
              >
                <span className="material-symbols-outlined text-title-sm">replay</span>
                <span>Replay Screen Animation</span>
              </button>
              {onReplaySplash && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onReplaySplash();
                  }}
                  className="w-full py-gutter-sm rounded-full bg-surface-elevated text-on-surface font-label text-label-sm flex items-center justify-center gap-gutter-xs cursor-pointer hover:opacity-90 transition-opacity"
                >
                  <span className="material-symbols-outlined text-title-sm">play_circle</span>
                  <span>Replay Startup Logo Intro</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Modal Footer Actions */}
        <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-sm border-t border-outline-subtle">
          <button
            type="button"
            onClick={onResetTheme}
            className="w-full py-gutter-md rounded-full bg-surface-elevated text-on-surface font-label text-label-lg cursor-pointer hover:opacity-90 transition-opacity"
          >
            Reset Default
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-gutter-md rounded-full bg-neon-lime text-on-neon-lime font-label text-label-lg cursor-pointer hover:opacity-90 transition-opacity"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
