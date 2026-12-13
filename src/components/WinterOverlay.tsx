interface WinterOverlayProps {
  enabled?: boolean;
  snowSpeed?: number;
}

const FLAKES = [
  { type: 'dot', left: '5%', size: 5, dur: 9, delay: -1.2, op: '0.82', drift: '14px' },
  { type: 'glyph', left: '11%', size: 13, dur: 11.5, delay: -5.8, op: '0.72', drift: '-12px' },
  { type: 'dot', left: '16%', size: 6, dur: 8.5, delay: -3.4, op: '0.88', drift: '18px' },
  { type: 'dot', left: '23%', size: 4, dur: 10.5, delay: -7.6, op: '0.7', drift: '-14px' },
  { type: 'glyph', left: '28%', size: 11, dur: 12.5, delay: -2.1, op: '0.68', drift: '15px' },
  { type: 'dot', left: '35%', size: 5, dur: 9.2, delay: -6.2, op: '0.85', drift: '12px' },
  { type: 'dot', left: '46%', size: 6, dur: 7.8, delay: -5, op: '0.85', drift: '-16px' },
  { type: 'glyph', left: '52%', size: 13, dur: 10.2, delay: -8.3, op: '0.76', drift: '10px' },
  { type: 'dot', left: '62%', size: 5, dur: 8.8, delay: -3, op: '0.8', drift: '-12px' },
  { type: 'glyph', left: '68%', size: 12, dur: 12, delay: -9.4, op: '0.72', drift: '16px' },
  { type: 'dot', left: '74%', size: 6, dur: 8.8, delay: -3.9, op: '0.88', drift: '-15px' },
  { type: 'dot', left: '86%', size: 5, dur: 9.2, delay: -8, op: '0.82', drift: '12px' },
  { type: 'dot', left: '93%', size: 4, dur: 10, delay: -4.5, op: '0.7', drift: '-10px' },
] as const;

export function WinterOverlay({ enabled = true, snowSpeed = 1 }: WinterOverlayProps) {
  if (!enabled) return null;

  const factor = snowSpeed > 0 ? 1 / snowSpeed : 1;

  return (
    <div className="xmas-sky" aria-hidden="true">
      {FLAKES.map((f, idx) =>
        f.type === 'dot' ? (
          <span
            key={idx}
            className="snowflake"
            style={{
              left: f.left,
              width: `${f.size}px`,
              height: `${f.size}px`,
              animationDuration: `${(f.dur * factor).toFixed(2)}s`,
              animationDelay: `${(f.delay * factor).toFixed(2)}s`,
              ['--sf-op' as string]: f.op,
              ['--sf-drift' as string]: f.drift,
            }}
          />
        ) : (
          <span
            key={idx}
            className="snowflake-glyph"
            style={{
              left: f.left,
              fontSize: `${f.size}px`,
              animationDuration: `${(f.dur * factor).toFixed(2)}s`,
              animationDelay: `${(f.delay * factor).toFixed(2)}s`,
              ['--sf-op' as string]: f.op,
              ['--sf-drift' as string]: f.drift,
            }}
          >
            ❄
          </span>
        )
      )}

      <svg
        className="xmas-santa"
        style={{ animationDuration: `${(15 * factor).toFixed(2)}s` }}
        viewBox="0 0 220 52"
        fill="currentColor"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="8" cy="30" r="1.4" opacity="0.5" />
        <circle cx="18" cy="26" r="1.8" opacity="0.65" />
        <circle cx="29" cy="32" r="1.3" opacity="0.55" />
        <path
          d="M36 37 C46 43 68 43 82 37 L86 33 L82 33 C76 38 48 39 40 34 Z"
          opacity="0.95"
        />
        <path
          d="M44 34 L46 23 C46 21 49 21 51 23 L56 26 L68 25 C73 25 76 28 77 33 Z"
          opacity="0.9"
        />
        <circle cx="54" cy="18" r="4.5" />
        <path d="M50 15 L54 9 L59 15 Z" />
        <circle cx="59" cy="11" r="1.6" />
        <path
          d="M49 22 C45 20 42 22 43 27 L47 32 L54 31 Z"
          opacity="0.8"
        />
        <path
          d="M77 28 L126 24 M77 29 L166 22"
          stroke="currentColor"
          strokeWidth="0.9"
          fill="none"
          opacity="0.55"
        />
        <path d="M122 25 C127 21 136 21 141 24 L145 19 L147 22 L144 27 L149 34 L146 35 L141 29 L130 30 L125 36 L122 35 L126 28 L119 26 Z" />
        <path
          d="M144 19 L141 13 M144 19 L147 13 M143 16 L140 15 M146 16 L149 15"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
          fill="none"
        />
        <path d="M162 23 C167 19 176 19 181 22 L185 17 L187 20 L184 25 L189 32 L186 33 L181 27 L170 28 L165 34 L162 33 L166 26 L159 24 Z" />
        <path
          d="M184 17 L181 11 M184 17 L187 11 M183 14 L180 13 M186 14 L189 13"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
    </div>
  );
}
