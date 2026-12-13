import type { TabId } from '../types/finance';
import { SnowBank } from './SnowBank';

interface BottomNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  showSnowbanks?: boolean;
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
}: BottomNavProps) {
  return (
    <nav
      aria-label="Main Navigation"
      className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[366px] z-40 bg-surface-secondary border border-outline rounded-full px-gutter-sm py-gutter-xs grid grid-cols-5 items-center shadow-2xl glass-nav"
    >
      <SnowBank variant="nav" visible={showSnowbanks} />
      {NAV_ITEMS.map((item) => {
        const isActive = activeTab === item.id;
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
            <span
              className="material-symbols-outlined text-title-md"
              style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
            >
              {item.icon}
            </span>
            <span className="font-label text-label-sm whitespace-nowrap">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
