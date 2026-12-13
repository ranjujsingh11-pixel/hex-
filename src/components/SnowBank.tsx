interface SnowBankProps {
  variant: 'nav' | 'card' | 'fab';
  visible?: boolean;
}

export function SnowBank({ variant, visible = true }: SnowBankProps) {
  if (!visible) return null;

  if (variant === 'nav') {
    return (
      <svg
        className="snow-bank -top-3.5 left-3 right-3 w-[calc(100%-24px)] h-6"
        viewBox="0 0 342 26"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="snowGradNav" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="65%" stopColor="var(--color-on-neon-lime-container, #E8DDFF)" />
            <stop offset="100%" stopColor="var(--color-neon-lime, #C8B5FF)" />
          </linearGradient>
        </defs>
        <path
          d="M4 15 C12 5, 32 2, 48 9 C60 14, 72 4, 90 7 C106 10, 120 2, 140 8 C156 12, 170 15, 188 9 C204 4, 222 3, 240 9 C254 14, 268 5, 286 8 C302 10, 322 3, 338 14 C332 18, 322 16, 312 15 C298 14, 286 18, 272 15 C262 13, 258 22, 255 24 C252 22, 251 14, 238 14 C222 14, 206 18, 190 15 C174 12, 160 17, 144 14 C132 12, 126 22, 123 25 C120 22, 119 14, 104 14 C88 14, 74 18, 58 15 C42 13, 28 18, 14 16 C8 15, 5 17, 4 15 Z"
          fill="url(#snowGradNav)"
        />
      </svg>
    );
  }

  if (variant === 'card') {
    return (
      <svg
        className="snow-bank -top-3 left-2 right-2 w-[calc(100%-16px)] h-5"
        viewBox="0 0 342 22"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="snowGradCard" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="65%" stopColor="var(--color-on-neon-lime-container, #E8DDFF)" />
            <stop offset="100%" stopColor="var(--color-neon-lime, #C8B5FF)" />
          </linearGradient>
        </defs>
        <path
          d="M2 12 C18 3, 46 2, 74 7 C98 11, 128 3, 162 7 C192 10, 224 3, 260 7 C290 10, 318 4, 340 12 C336 16, 326 14, 316 13 C300 11, 286 15, 270 13 C262 12, 258 20, 255 22 C252 20, 251 12, 236 12 C214 12, 194 16, 172 13 C152 10, 134 15, 114 13 C102 12, 98 20, 95 22 C92 20, 91 12, 76 12 C56 12, 38 15, 20 13 C10 12, 5 15, 2 12 Z"
          fill="url(#snowGradCard)"
        />
      </svg>
    );
  }

  return (
    <svg
      className="snow-bank -top-2.5 left-0 w-full h-5"
      viewBox="0 0 56 20"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="snowGradFab" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="70%" stopColor="var(--color-on-neon-lime-container, #E8DDFF)" />
          <stop offset="100%" stopColor="var(--color-neon-lime, #C8B5FF)" />
        </linearGradient>
      </defs>
      <path
        d="M5 13 C8 4, 18 2, 28 3 C38 4, 48 5, 51 13 C48 16, 44 12, 39 11 C34 10, 29 14, 24 12 C20 11, 18 17, 16 19 C14 17, 14 11, 10 12 C7 13, 6 15, 5 13 Z"
        fill="url(#snowGradFab)"
      />
    </svg>
  );
}
