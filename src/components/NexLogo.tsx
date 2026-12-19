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
  showRim = false,
}: NexLogoProps) {
  return (
    <div
      style={{ width: size, height: size }}
      className={`relative shrink-0 bg-transparent flex items-center justify-center ${
        showRim ? 'drop-shadow-[0_10px_24px_rgba(0,0,0,0.55)]' : ''
      } ${animated ? 'nex-logo-body' : ''} ${className}`.trim()}
    >
      <img
        src="/icon-512.png"
        alt="Expense Tracker logo"
        referrerPolicy="no-referrer"
        className="w-full h-full object-contain select-none pointer-events-none drop-shadow-[0_8px_20px_rgba(0,0,0,0.45)]"
      />
    </div>
  );
}
