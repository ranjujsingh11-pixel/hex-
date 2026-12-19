import { useMemo } from 'react';
import type { TransactionItem } from '../types/finance';
import {
  buildAvailableMonthKeys,
  formatINR,
  formatMonthLong,
} from '../utils/formatters';

interface MonthPickerModalProps {
  open: boolean;
  selectedMonthKey: string;
  currentMonthKey: string;
  showAllOption?: boolean;
  isAllSelected?: boolean;
  transactions: TransactionItem[];
  onSelectMonth: (monthKey: string) => void;
  onSelectAll?: () => void;
  onClose: () => void;
}

export function MonthPickerModal({
  open,
  selectedMonthKey,
  currentMonthKey,
  showAllOption = false,
  isAllSelected = false,
  transactions,
  onSelectMonth,
  onSelectAll,
  onClose,
}: MonthPickerModalProps) {
  const monthRows = useMemo(() => {
    const keys = buildAvailableMonthKeys(
      transactions.map((t) => t.monthKey),
      currentMonthKey,
      12
    );

    const stats = new Map<string, { expenses: number; count: number }>();
    for (const tx of transactions) {
      const prev = stats.get(tx.monthKey) || { expenses: 0, count: 0 };
      prev.count += 1;
      if (tx.type === 'expense') prev.expenses += tx.amount;
      stats.set(tx.monthKey, prev);
    }

    return keys.map((key) => {
      const st = stats.get(key) || { expenses: 0, count: 0 };
      return {
        key,
        label: formatMonthLong(key),
        isCurrent: key === currentMonthKey,
        expenses: st.expenses,
        count: st.count,
      };
    });
  }, [transactions, currentMonthKey]);

  const allStats = useMemo(() => {
    let expenses = 0;
    for (const tx of transactions) {
      if (tx.type === 'expense') expenses += tx.amount;
    }
    return { expenses, count: transactions.length };
  }, [transactions]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end justify-center sheet-backdrop-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Select Month"
    >
      <div
        className="w-full max-w-md max-h-[78dvh] bg-surface-card border-t border-x border-outline rounded-t-[28px] px-5 pt-2.5 pb-[max(20px,env(safe-area-inset-bottom))] flex flex-col gap-3 shadow-2xl sheet-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-on-surface-secondary/40 mx-auto" />

        <div className="flex items-center justify-between pt-1">
          <div>
            <h2 className="font-headline text-[19px] font-bold text-on-surface">
              Select Month
            </h2>
            <p className="font-body text-[12px] text-on-surface-secondary">
              Browse current or past monthly records
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-surface-elevated border border-outline/70 text-on-surface flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-1.5 pr-0.5">
          {showAllOption && onSelectAll && (
            <button
              type="button"
              onClick={() => {
                onSelectAll();
                onClose();
              }}
              className={`w-full px-4 py-3 rounded-2xl border flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
                isAllSelected
                  ? 'bg-neon-lime-container border-neon-lime/45 text-on-neon-lime-container'
                  : 'bg-surface-secondary border-outline-subtle text-on-surface hover:bg-surface-elevated/70'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="material-symbols-outlined text-[20px] shrink-0">
                  calendar_month
                </span>
                <div className="flex flex-col min-w-0">
                  <span className="font-title text-[14px] font-semibold truncate">
                    All recorded
                  </span>
                  <span
                    className={`font-body text-[12px] ${
                      isAllSelected
                        ? 'text-on-neon-lime-container/80'
                        : 'text-on-surface-secondary'
                    }`}
                  >
                    {allStats.count} {allStats.count === 1 ? 'entry' : 'entries'}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono text-[13px] tabular-nums">
                  {formatINR(allStats.expenses)}
                </span>
                {isAllSelected && (
                  <span className="material-symbols-outlined text-[18px] text-neon-lime">
                    check_circle
                  </span>
                )}
              </div>
            </button>
          )}

          {monthRows.map((row) => {
            const active = !isAllSelected && row.key === selectedMonthKey;
            return (
              <button
                key={row.key}
                type="button"
                onClick={() => {
                  onSelectMonth(row.key);
                  onClose();
                }}
                className={`w-full px-4 py-3 rounded-2xl border flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
                  active
                    ? 'bg-neon-lime-container border-neon-lime/45 text-on-neon-lime-container'
                    : 'bg-surface-secondary border-outline-subtle text-on-surface hover:bg-surface-elevated/70'
                }`}
              >
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-title text-[14px] font-semibold truncate">
                      {row.label}
                    </span>
                    {row.isCurrent && (
                      <span
                        className={`font-label text-[11px] ${
                          active ? 'text-neon-lime' : 'text-on-surface-secondary'
                        }`}
                      >
                        · Current
                      </span>
                    )}
                  </div>
                  <span
                    className={`font-body text-[12px] ${
                      active
                        ? 'text-on-neon-lime-container/80'
                        : 'text-on-surface-secondary'
                    }`}
                  >
                    {row.count === 0
                      ? 'No entries'
                      : `${row.count} ${row.count === 1 ? 'entry' : 'entries'}`}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`font-mono text-[13px] tabular-nums ${
                      row.expenses > 0 || active
                        ? ''
                        : 'text-on-surface-secondary'
                    }`}
                  >
                    {formatINR(row.expenses)}
                  </span>
                  {active && (
                    <span className="material-symbols-outlined text-[18px] text-neon-lime">
                      check_circle
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
