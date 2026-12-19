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
  return (
    <div
      style={{ width: size, height: size }}
      className={`relative shrink-0 overflow-hidden bg-white flex items-center justify-center rounded-[24%] ${
        showRim ? 'ring-1 ring-white/25 shadow-[0_8px_24px_rgba(0,0,0,0.45)]' : ''
      } ${animated ? 'nex-logo-body' : ''} ${className}`.trim()}
    >
      <img
        src="/icon-512.png"
        alt="Expense Tracker logo"
        referrerPolicy="no-referrer"
        onError={(e) => {
          const img = e.currentTarget;
          if (!img.dataset.fallback) {
            img.dataset.fallback = '1';
            img.src = '/assets/aistudio/WhatsApp_Image_2026-12-13_at_7.14.54_PM_c2a5d21e.jpeg';
          }
        }}
        className="w-full h-full object-cover select-none pointer-events-none"
      />
    </div>
  );
}
