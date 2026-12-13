import type { TabId } from '../types/finance';
import { SnowBank } from './SnowBank';

interface BottomNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  showSnowbanks?: boolean;
  hasAppUpdate?: boolean;
}

const NAV_ITEMS: Array<{ id: TabId; label: string; icon: string }> = [
  { id: 'activity', label: 'Activity', icon: 'receipt_long' },
  { id: 'summary', label: 'Summary', icon: 'pie_chart' },
  { id: 'budget', label: 'Budget', icon: 'account_balance_wallet' },
  { id: 'analytics', label: 'Analytics', icon: 'bar_chart' },
  { id: 'accounts', label: 'Accounts', icon: 'account_balance' },
];

export function BottomNav({
  activeTab,
  onSelectTab,
  showSnowbanks = true,
  hasAppUpdate = false,
}: BottomNavProps) {
  return (
    <nav
      aria-label="Main Navigation"
      className="relative mx-auto w-[calc(100%-24px)] max-w-[366px] z-40 bg-surface-secondary border border-outline rounded-full px-gutter-sm py-gutter-xs grid grid-cols-5 items-center shadow-2xl glass-nav"
    >
      <SnowBank variant="nav" visible={showSnowbanks} />
      {NAV_ITEMS.map((item) => {
        const isActive = activeTab === item.id;
        const showDot = item.id === 'accounts' && hasAppUpdate;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTab(item.id)}
            aria-current={isActive ? 'page' : undefined}
            className={
              isActive
                ? 'nav-tab-active flex flex-col items-center justify-center gap-0.5 py-gutter-xs rounded-full cursor-pointer'
                : 'nav-tab-item flex flex-col items-center justify-center gap-0.5 py-gutter-xs rounded-full text-on-surface-secondary cursor-pointer'
            }
          >
            <span className="relative inline-flex items-center justify-center">
              <span
                className="material-symbols-outlined text-title-md"
                style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
              >
                {item.icon}
              </span>
              {showDot && (
                <span
                  aria-label="Update available"
                  className="absolute -top-0.5 -right-1.5 w-2 h-2 rounded-full bg-neon-lime ring-2 ring-surface-secondary"
                />
              )}
            </span>
            <span className="font-label text-label-sm whitespace-nowrap">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
