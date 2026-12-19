import { useCallback, useEffect, useRef, useState } from 'react';
import { NexLogo } from './NexLogo';

interface SplashScreenProps {
  motionDisabled?: boolean;
  onFinish: () => void;
}

export function SplashScreen({ motionDisabled = false, onFinish }: SplashScreenProps) {
  const [exiting, setExiting] = useState(false);
  const finishedRef = useRef(false);

  const completeSplash = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinish();
  }, [onFinish]);

  const handleDismiss = useCallback(() => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(completeSplash, 320);
  }, [completeSplash, exiting]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isReduced = motionDisabled || prefersReduced;

    const holdDuration = isReduced ? 450 : 1550;
    const fadeDuration = isReduced ? 220 : 340;

    const exitTimer = window.setTimeout(() => {
      setExiting(true);
    }, holdDuration);

    const finishTimer = window.setTimeout(() => {
      completeSplash();
    }, holdDuration + fadeDuration);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(finishTimer);
    };
  }, [completeSplash, motionDisabled]);

  return (
    <div
      role="status"
      aria-label="Starting Expense Tracker"
      onClick={handleDismiss}
      className={`fixed inset-0 z-50 bg-surface glass-backdrop flex flex-col items-center justify-center px-page-margin select-none cursor-pointer transition-all duration-300 ease-out ${
        exiting ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      <div className="relative flex flex-col items-center justify-center gap-gutter-xl">
        {/* Ambient Accent Aura behind Logo */}
        <div
          aria-hidden="true"
          className="splash-aura absolute w-52 h-52 rounded-full pointer-events-none"
        />

        {/* Animated Logo Mark */}
        <div className="relative z-10 flex items-center justify-center drop-shadow-[0_18px_36px_rgba(0,0,0,0.65)]">
          <NexLogo size={140} animated />
        </div>

        {/* Wordmark & Tagline */}
        <div className="relative z-10 flex flex-col items-center gap-gutter-xs text-center">
          <h1 className="splash-wordmark font-display text-[30px] leading-tight font-bold tracking-tight text-on-surface">
            Expense Tracker
          </h1>
          <p className="splash-tagline font-body text-body-md text-on-surface-secondary">
            Personal Finance &amp; Cashflow
          </p>
        </div>

        {/* Sleek Loading Shimmer Track */}
        <div
          aria-hidden="true"
          className="splash-track relative z-10 w-36 h-1 rounded-full bg-surface-elevated overflow-hidden mt-gutter-sm"
        >
          <div className="splash-progress h-full w-full rounded-full bg-gradient-to-r from-[#57B3DC] via-neon-lime to-[#57B3DC]" />
        </div>
      </div>

      <span className="splash-skip absolute bottom-[max(28px,env(safe-area-inset-bottom))] font-label text-label-sm text-on-surface-secondary/70">
        Tap anywhere to continue
      </span>
    </div>
  );
}
