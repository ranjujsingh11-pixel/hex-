import { useMemo, useState } from 'react';
import type { TabId, TransactionItem } from '../../types/finance';
import {
  formatClockOnly,
  formatCompactK,
  formatDateHeader,
  formatINR,
  formatINRSigned,
  formatMonthLabel,
  formatMonthLong,
  formatMonthShort,
  shiftMonthKey,
} from '../../utils/formatters';
import { SnowBank } from '../SnowBank';

interface ActivityScreenProps {
  transactions: TransactionItem[];
  monthlyExpenses: number;
  selectedMonthKey: string;
  currentMonthKey: string;
  periodMode: 'this_month' | 'all';
  onOpenMonthPicker: () => void;
  onNavigate: (tab: TabId) => void;
  onOpenQuickAdd: () => void;
  onDeleteTransaction: (tx: TransactionItem) => void;
  showSnowbanks: boolean;
  onOpenCustomizer: () => void;
}

type FilterMode = 'all' | 'income' | 'expense';
type SortMode = 'newest' | 'highest' | 'lowest';

export function ActivityScreen({
  transactions,
  monthlyExpenses,
  selectedMonthKey,
  currentMonthKey,
  periodMode,
  onOpenMonthPicker,
  onNavigate,
  onOpenQuickAdd,
  onDeleteTransaction,
  showSnowbanks,
  onOpenCustomizer,
}: ActivityScreenProps) {
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [activeBarIdx, setActiveBarIdx] = useState<number | null>(null);
  const [selectedTx, setSelectedTx] = useState<TransactionItem | null>(null);

  const prevMonthKey = useMemo(() => shiftMonthKey(selectedMonthKey, -1), [selectedMonthKey]);
  const selectedShortMonth = useMemo(() => formatMonthShort(selectedMonthKey), [selectedMonthKey]);
  const prevShortMonth = useMemo(() => formatMonthShort(prevMonthKey), [prevMonthKey]);
  const selectedLongMonth = useMemo(() => formatMonthLong(selectedMonthKey), [selectedMonthKey]);
  const periodLabel =
    periodMode === 'all'
      ? 'All recorded'
      : selectedMonthKey === currentMonthKey
      ? `This month · ${selectedShortMonth}`
      : formatMonthLabel(selectedMonthKey);

  const allExpenses = useMemo(
    () => transactions.filter((t) => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0),
    [transactions]
  );
  const displayedExpenses = periodMode === 'this_month' ? monthlyExpenses : allExpenses;

  const prevMonthExpenses = useMemo(
    () =>
      transactions
        .filter((t) => t.type === 'expense' && t.monthKey === prevMonthKey)
        .reduce((sum, t) => sum + t.amount, 0),
    [transactions, prevMonthKey]
  );
  const deltaPct =
    periodMode === 'this_month' && prevMonthExpenses > 0
      ? Math.round(((prevMonthExpenses - monthlyExpenses) / prevMonthExpenses) * 100)
      : null;

  // Compute 16 day-bucket spend bars across the 31 days of the month
  const dailyBars = useMemo(() => {
    const buckets = new Array<number>(16).fill(0);
    const expensesOnly = transactions.filter(
      (t) => t.type === 'expense' && (periodMode === 'all' || t.monthKey === selectedMonthKey)
    );
    if (expensesOnly.length === 0) {
      return buckets.map((val, idx) => ({
        bucket: idx,
        amount: val,
        pct: 0,
        dayRange: `${idx * 2 + 1}–${Math.min(31, idx * 2 + 2)} ${
          periodMode === 'this_month' ? selectedShortMonth : 'day'
        }`,
      }));
    }

    for (const tx of expensesOnly) {
      const bucketIdx = Math.min(15, Math.max(0, Math.floor((tx.dayOfMonth - 1) / 2)));
      buckets[bucketIdx] += tx.amount;
    }

    const maxVal = Math.max(...buckets, 1);
    return buckets.map((val, idx) => {
      const pct = val > 0 ? Math.max(14, Math.min(96, Math.round((val / maxVal) * 100))) : 0;
      return {
        bucket: idx,
        amount: val,
        pct,
        dayRange: `${idx * 2 + 1}–${Math.min(31, idx * 2 + 2)} ${
          periodMode === 'this_month' ? selectedShortMonth : 'day'
        }`,
      };
    });
  }, [transactions, periodMode, selectedMonthKey, selectedShortMonth]);

  const peakBar = useMemo(() => {
    return Math.max(...dailyBars.map((b) => b.amount), 0);
  }, [dailyBars]);

  const avgBar = useMemo(() => {
    const active = dailyBars.filter((b) => b.amount > 0);
    if (active.length === 0) return 0;
    const sum = active.reduce((acc, b) => acc + b.amount, 0);
    return Math.round(sum / active.length);
  }, [dailyBars]);

  const filteredTransactions = useMemo(() => {
    let list = [...transactions];
    if (periodMode === 'this_month') {
      list = list.filter((t) => t.monthKey === selectedMonthKey);
    }
    if (filterMode !== 'all') {
      list = list.filter((t) => t.type === filterMode);
    }
    if (sortMode === 'highest') {
      list.sort((a, b) => b.amount - a.amount);
    } else if (sortMode === 'lowest') {
      list.sort((a, b) => a.amount - b.amount);
    } else {
      list.sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
    }
    return list;
  }, [transactions, periodMode, selectedMonthKey, filterMode, sortMode]);

  const groupedTransactions = useMemo(() => {
    if (sortMode !== 'newest') {
      return [
        {
          dateKey: sortMode === 'highest' ? 'Sorted by Highest Amount' : 'Sorted by Lowest Amount',
          headerLabel: sortMode === 'highest' ? 'Highest to Lowest' : 'Lowest to Highest',
          netTotal: filteredTransactions.reduce(
            (acc, t) => acc + (t.type === 'income' ? t.amount : -t.amount),
            0
          ),
          isSignedNet: true,
          items: filteredTransactions,
        },
      ];
    }

    const groups = new Map<string, TransactionItem[]>();
    for (const tx of filteredTransactions) {
      const dateKey = tx.occurredAt.split(' ')[0] || '2026-12-10';
      const arr = groups.get(dateKey) || [];
      arr.push(tx);
      groups.set(dateKey, arr);
    }

    return Array.from(groups.entries()).map(([dateKey, items]) => {
      const hasIncome = items.some((i) => i.type === 'income');
      const net = items.reduce(
        (acc, t) => acc + (t.type === 'income' ? t.amount : -t.amount),
        0
      );
      const allExpenses = items.every((i) => i.type === 'expense');
      return {
        dateKey,
        headerLabel: formatDateHeader(dateKey),
        netTotal: allExpenses ? Math.abs(net) : net,
        isSignedNet: hasIncome,
        items,
      };
    });
  }, [filteredTransactions, sortMode]);

  const cycleSortMode = () => {
    setSortMode((prev) =>
      prev === 'newest' ? 'highest' : prev === 'highest' ? 'lowest' : 'newest'
    );
  };

  return (
    <>
      {/* Top Header & Centered Spend Summary */}
      <header className="px-page-margin pt-gutter-xl pb-gutter-sm flex flex-col items-center relative">
        <button
          type="button"
          onClick={() => onNavigate('accounts')}
          aria-label="Accounts & Settings"
          className="absolute left-page-margin top-gutter-xl w-10 h-10 rounded-full bg-surface-card border border-outline-subtle flex items-center justify-center text-on-surface glass-card cursor-pointer hover:bg-surface-elevated transition-colors"
        >
          <span className="material-symbols-outlined text-title-md">tune</span>
        </button>

        <button
          type="button"
          onClick={onOpenCustomizer}
          aria-label="Customize theme and motion"
          className="absolute right-page-margin top-gutter-xl w-10 h-10 rounded-full bg-surface-card border border-outline-subtle flex items-center justify-center text-neon-lime glass-card cursor-pointer hover:bg-surface-elevated transition-colors"
        >
          <span className="material-symbols-outlined text-title-md">palette</span>
        </button>

        <button
          type="button"
          onClick={onOpenMonthPicker}
          aria-label="Select month"
          className="mt-gutter-lg inline-flex items-center gap-gutter-xs px-3 py-1 rounded-full bg-surface-card/70 border border-outline-subtle text-on-surface-secondary hover:text-on-surface font-body text-body-md cursor-pointer transition-colors stretch-row"
        >
          <span>{periodLabel}</span>
          <span className="material-symbols-outlined text-title-sm">keyboard_arrow_down</span>
        </button>

        <h1
          className="font-display text-display-lg-mobile text-on-surface tabular-nums mt-gutter-xs stretch-row"
          style={{ animationDelay: '40ms' }}
        >
          {formatINR(displayedExpenses)}
        </h1>

        <div
          className="inline-flex items-center gap-gutter-xs mt-gutter-xs stretch-row"
          style={{ animationDelay: '70ms' }}
        >
          {deltaPct !== null ? (
            <>
              <span className="w-4 h-4 rounded-full bg-neon-lime text-on-neon-lime flex items-center justify-center">
                <span className="material-symbols-outlined text-label-sm">
                  {deltaPct >= 0 ? 'arrow_downward' : 'arrow_upward'}
                </span>
              </span>
              <span className="font-label text-label-sm text-neon-lime tabular-nums">
                {Math.abs(deltaPct)}% from {prevShortMonth}
              </span>
            </>
          ) : (
            <span className="font-label text-label-sm text-on-surface-secondary">
              {filteredTransactions.length === 0
                ? periodMode === 'all'
                  ? 'No entries yet · Tap + to add'
                  : `No entries in ${selectedLongMonth}`
                : periodMode === 'this_month'
                ? `${selectedLongMonth} spend`
                : 'All recorded spend'}
            </span>
          )}
        </div>
      </header>

      <main className="px-page-margin flex flex-col gap-gutter-lg pb-20">
        {/* Daily Spend Bar Chart */}
        <section aria-label="Daily Spending Bars" className="pt-gutter-sm relative stretch-row">
          {activeBarIdx !== null && dailyBars[activeBarIdx] && (
            <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 px-gutter-md py-gutter-xs rounded-full bg-surface-elevated border border-outline text-on-surface font-mono text-mono-sm whitespace-nowrap shadow-lg">
              {dailyBars[activeBarIdx].dayRange}: {formatINR(dailyBars[activeBarIdx].amount)}
            </div>
          )}

          <div className="relative flex items-end gap-gutter-sm">
            <div className="flex-1 relative h-40 flex items-end justify-between gap-[3px] pb-gutter-xs">
              <div className="absolute left-0 right-0 bottom-[38%] border-t border-dashed border-outline pointer-events-none" />
              {dailyBars.map((bar, idx) => {
                const isPeak = bar.pct >= 55;
                return (
                  <button
                    key={bar.bucket}
                    type="button"
                    aria-label={`${bar.dayRange}: ${formatINR(bar.amount)}`}
                    onMouseEnter={() => setActiveBarIdx(idx)}
                    onMouseLeave={() => setActiveBarIdx(null)}
                    onClick={() => setActiveBarIdx((prev) => (prev === idx ? null : idx))}
                    className="w-2.5 sm:w-3 h-full rounded-full bg-surface-secondary/60 flex items-end justify-center cursor-pointer group focus:outline-none"
                  >
                    {bar.pct > 0 && (
                      <div
                        className={`w-1.5 rounded-full transition-opacity stretch-bar-y ${
                          isPeak ? 'bg-neon-lime' : 'bg-on-surface'
                        } group-hover:opacity-80`}
                        style={{ height: `${bar.pct}%`, animationDelay: `${idx * 25}ms` }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="h-40 flex flex-col justify-between items-end font-mono text-mono-sm text-on-surface-secondary tabular-nums pb-gutter-xs">
              <span>{formatCompactK(peakBar)}</span>
              <span className="text-on-surface border-b border-dashed border-outline pb-0.5">
                {formatCompactK(avgBar)}
              </span>
              <span>0</span>
            </div>
          </div>

          <div className="flex items-center justify-between pr-10 font-mono text-mono-sm text-on-surface-secondary tabular-nums">
            <span>1</span>
            <span>9</span>
            <span>16</span>
            <span>24</span>
            <span>31</span>
          </div>
        </section>

        {/* Snow-Capped Filter Pills */}
        <section
          aria-label="Activity Filters"
          className="flex items-center gap-gutter-sm overflow-x-auto pt-gutter-xs pb-gutter-xs stretch-row"
          style={{ animationDelay: '70ms' }}
        >
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'income', label: 'Income' },
              { id: 'expense', label: 'Expenses' },
            ] as const
          ).map((tab) => {
            const active = filterMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilterMode(tab.id)}
                className={
                  active
                    ? 'snow-cap shrink-0 px-gutter-lg py-gutter-sm rounded-full bg-neon-lime text-on-neon-lime font-label text-label-sm cursor-pointer'
                    : 'snow-cap shrink-0 px-gutter-lg py-gutter-sm rounded-full bg-surface-card border border-outline-subtle text-on-surface font-label text-label-sm glass-card cursor-pointer hover:bg-surface-elevated transition-colors'
                }
              >
                <span>{tab.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={cycleSortMode}
            className={`snow-cap shrink-0 px-gutter-lg py-gutter-sm rounded-full font-label text-label-sm cursor-pointer transition-colors ${
              sortMode !== 'newest'
                ? 'bg-neon-lime-container text-on-neon-lime-container border border-neon-lime/40'
                : 'bg-surface-card border border-outline-subtle text-on-surface glass-card hover:bg-surface-elevated'
            }`}
          >
            <span>
              {sortMode === 'newest'
                ? 'Sort by'
                : sortMode === 'highest'
                ? 'Sort: High'
                : 'Sort: Low'}
            </span>
          </button>
        </section>

        {/* Date-Grouped Transactions */}
        <section aria-label="Recent Activity" className="flex flex-col gap-gutter-lg">
          {groupedTransactions.map((group, groupIndex) => (
            <div
              key={group.dateKey}
              className="flex flex-col gap-gutter-sm stretch-row"
              style={{ animationDelay: `${110 + groupIndex * 55}ms` }}
            >
              <div className="flex items-center justify-between px-gutter-xs">
                <span className="font-body text-body-sm text-on-surface-secondary">
                  {group.headerLabel}
                </span>
                <span className="font-mono text-mono-sm text-on-surface-secondary tabular-nums">
                  {group.isSignedNet && group.netTotal > 0
                    ? `+${formatINR(group.netTotal)}`
                    : formatINR(Math.abs(group.netTotal))}
                </span>
              </div>

              <div className="relative bg-surface-card border border-outline-subtle rounded-xl divide-y divide-outline-subtle glass-card">
                {groupIndex === 0 && <SnowBank variant="card" visible={showSnowbanks} />}
                {group.items.map((tx) => {
                  const isIncome = tx.type === 'income';
                  return (
                    <button
                      key={tx.id}
                      type="button"
                      onClick={() => setSelectedTx(tx)}
                      className="w-full text-left p-gutter-lg flex items-center justify-between gap-gutter-md hover:bg-surface-elevated/40 transition-colors cursor-pointer first:rounded-t-xl last:rounded-b-xl"
                    >
                      <div className="flex items-center gap-gutter-md">
                        <span
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            isIncome
                              ? 'bg-neon-lime-container text-on-neon-lime-container'
                              : 'bg-surface-elevated text-on-surface'
                          }`}
                        >
                          <span className="material-symbols-outlined text-title-md">{tx.icon}</span>
                        </span>
                        <div className="flex flex-col">
                          <span className="font-title text-title-md text-on-surface">
                            {tx.title}
                          </span>
                          <span className="font-body text-body-sm text-on-surface-secondary">
                            {tx.category} · {formatClockOnly(tx.occurredAt)}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`font-title text-title-md tabular-nums ${
                          isIncome ? 'text-neon-lime' : 'text-on-surface'
                        }`}
                      >
                        {formatINRSigned(tx.amount, tx.type)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {groupedTransactions.length === 0 && (
            <div
              className="bg-surface-card border border-outline-subtle rounded-xl p-gutter-xl text-center flex flex-col items-center gap-gutter-md glass-card stretch-row"
              style={{ animationDelay: '120ms' }}
            >
              <p className="font-body text-body-md text-on-surface-secondary">
                {transactions.length === 0
                  ? 'No entries recorded yet. Add your first expense.'
                  : 'No matching transactions found.'}
              </p>
              <button
                type="button"
                onClick={onOpenQuickAdd}
                className="px-gutter-lg py-gutter-sm rounded-full bg-neon-lime text-on-neon-lime font-label text-label-sm cursor-pointer hover:opacity-90 transition-opacity"
              >
                + Add Entry
              </button>
            </div>
          )}
        </section>
      </main>

      {/* Transaction Detail / Delete Sheet */}
      {selectedTx && (
        <div
          className="fixed inset-0 z-50 bg-surface/80 backdrop-blur-md flex items-end justify-center p-gutter-lg"
          onClick={() => setSelectedTx(null)}
        >
          <div
            className="w-full max-w-md bg-surface-card border border-outline rounded-xl p-gutter-xl flex flex-col gap-gutter-md glass-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-gutter-md">
                <span className="w-10 h-10 rounded-xl bg-surface-elevated text-on-surface flex items-center justify-center">
                  <span className="material-symbols-outlined text-title-md">
                    {selectedTx.icon}
                  </span>
                </span>
                <div>
                  <h2 className="font-headline text-title-md text-on-surface">
                    {selectedTx.title}
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-secondary">
                    {selectedTx.category} · {selectedTx.occurredAt}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close details"
                onClick={() => setSelectedTx(null)}
                className="w-8 h-8 rounded-full bg-surface-elevated text-on-surface-secondary flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </div>

            <div className="py-gutter-sm border-y border-outline-subtle flex items-center justify-between">
              <span className="font-body text-body-sm text-on-surface-secondary">Amount</span>
              <span
                className={`font-display text-headline-lg tabular-nums ${
                  selectedTx.type === 'income' ? 'text-neon-lime' : 'text-on-surface'
                }`}
              >
                {formatINRSigned(selectedTx.amount, selectedTx.type)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                onDeleteTransaction(selectedTx);
                setSelectedTx(null);
              }}
              className="w-full py-gutter-md rounded-full bg-surface-elevated hover:bg-outline text-on-surface font-label text-label-lg cursor-pointer transition-colors"
            >
              Delete Entry
            </button>
          </div>
        </div>
      )}
    </>
  );
}
