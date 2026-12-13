import { useId } from 'react';

interface NexLogoProps {
  size?: number;
  className?: string;
  animated?: boolean;
  showRim?: boolean;
}

export function NexLogo({
  size = 40,
  className = '',
  animated = false,
  showRim = true,
}: NexLogoProps) {
  const uid = useId().replace(/:/g, '');
  const clipId = `nex-body-clip-${uid}`;
  const maskId = `nex-crescent-mask-${uid}`;

  const width = Math.round((size * 160) / 212);

  return (
    <svg
      width={width}
      height={size}
      viewBox="0 0 160 212"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="NEX logo"
      className={`${animated ? 'nex-logo-svg' : ''} ${className}`.trim()}
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M 142 78 A 62 62 0 1 0 18 78 A 124 118 0 0 0 142 196 Z" />
        </clipPath>
        <mask id={maskId}>
          <rect width="160" height="212" fill="white" />
          <circle cx="111.5" cy="68.5" r="11.5" fill="black" />
        </mask>
      </defs>

      <g className={animated ? 'nex-logo-body' : undefined}>
        <g clipPath={`url(#${clipId})`}>
          <path
            d="M 142 78 A 62 62 0 1 0 18 78 A 124 118 0 0 0 142 196 Z"
            fill="#0B0B0F"
          />
          <circle
            cx="131"
            cy="193"
            r="66"
            fill="#57B3DC"
            className={animated ? 'nex-logo-wing' : undefined}
          />
        </g>

        {showRim && (
          <path
            d="M 142 78 A 62 62 0 1 0 18 78 A 124 118 0 0 0 142 196 Z"
            stroke="rgba(255, 255, 255, 0.16)"
            strokeWidth="2"
          />
        )}
      </g>

      {/* Left Eye */}
      <g className={animated ? 'nex-logo-eye-left' : undefined}>
        <path
          d="M 77 56 C 74 44, 63 39, 51 41 C 36 44, 27 59, 29 77 C 31 94, 41 107, 57 109 C 68 110, 77 105, 77 95 Z"
          fill="#FFFFFF"
        />
        <g className={animated ? 'nex-logo-pupil-left' : undefined}>
          <circle cx="52.5" cy="73.5" r="14" fill="#0B0B0F" />
          <circle cx="52.5" cy="73.5" r="5.5" fill="#FFFFFF" />
        </g>
      </g>

      {/* Right Eye */}
      <g className={animated ? 'nex-logo-eye-right' : undefined}>
        <path
          d="M 83 56 C 86 44, 97 39, 109 41 C 124 44, 133 59, 131 77 C 129 94, 119 107, 103 109 C 92 110, 83 105, 83 95 Z"
          fill="#FFFFFF"
        />
        <circle
          cx="107"
          cy="74"
          r="14"
          fill="#0B0B0F"
          mask={`url(#${maskId})`}
          className={animated ? 'nex-logo-pupil-right' : undefined}
        />
      </g>
    </svg>
  );
}
