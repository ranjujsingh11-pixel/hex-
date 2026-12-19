import { useMemo, useState } from 'react';
import { HISTORICAL_MONTHS } from '../../data/defaultData';
import type { TabId, TransactionItem } from '../../types/finance';
import {
  formatINR,
  formatMonthLong,
  formatMonthShort,
  formatShortDayMonth,
  shiftMonthKey,
} from '../../utils/formatters';

interface AnalyticsScreenProps {
  monthLabel: string;
  selectedMonthKey: string;
  totalBalance: number;
  income: number;
  expenses: number;
  transactions: TransactionItem[];
  onOpenMonthPicker: () => void;
  onNavigate: (tab: TabId) => void;
  onOpenCustomizer: () => void;
}

type CashflowFilter = 'all' | 'income' | 'expense';

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export function AnalyticsScreen({
  monthLabel,
  selectedMonthKey,
  totalBalance,
  income,
  expenses,
  transactions,
  onOpenMonthPicker,
  onNavigate,
  onOpenCustomizer,
}: AnalyticsScreenProps) {
  const [filter, setFilter] = useState<CashflowFilter>('all');

  const prevMonthKey = useMemo(() => shiftMonthKey(selectedMonthKey, -1), [selectedMonthKey]);
  const selectedShortLabel = useMemo(() => formatMonthShort(selectedMonthKey), [selectedMonthKey]);
  const selectedLongName = useMemo(
    () => formatMonthLong(selectedMonthKey).split(' ')[0],
    [selectedMonthKey]
  );
  const prevLongName = useMemo(
    () => formatMonthLong(prevMonthKey).split(' ')[0],
    [prevMonthKey]
  );

  const seriesPoints = useMemo(() => {
    const windowKeys = [-5, -4, -3, -2, -1, 0].map((delta) =>
      shiftMonthKey(selectedMonthKey, delta)
    );
    const months = windowKeys.map((mk) => {
      const base = HISTORICAL_MONTHS.find((h) => h.monthKey === mk);
      const month = formatMonthShort(mk);
      if (mk === selectedMonthKey) {
        return { month, monthKey: mk, income, expenses };
      }
      const txIncome = transactions
        .filter((t) => t.monthKey === mk && t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);
      const txExpenses = transactions
        .filter((t) => t.monthKey === mk && t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);
      return {
        month,
        monthKey: mk,
        income: (base?.income || 0) + txIncome,
        expenses: (base?.expenses || 0) + txExpenses,
      };
    });
    const rawPeak = Math.max(...months.map((m) => Math.max(m.income, m.expenses)), 0);
    const maxVal = rawPeak > 0 ? rawPeak : 1;
    const xCoords = [8, 68, 129, 190, 251, 312];
    const toY = (val: number) => {
      if (rawPeak === 0) return 122;
      const clamped = Math.max(0, val);
      const y = 122 - (clamped / maxVal) * 108;
      return Math.round(Math.max(12, Math.min(124, y)));
    };

    const incomePts = months.map((m, idx) => ({
      x: xCoords[idx],
      y: toY(m.income),
    }));
    const expensePts = months.map((m, idx) => ({
      x: xCoords[idx],
      y: toY(m.expenses),
    }));

    const incomePath = buildSmoothPath(incomePts);
    const expensePath = buildSmoothPath(expensePts);

    return {
      months,
      peakIncome: rawPeak,
      incomePts,
      expensePts,
      incomeLine: incomePath,
      incomeArea: `${incomePath} L 312 130 L 8 130 Z`,
      expenseLine: expensePath,
      expenseArea: `${expensePath} L 312 130 L 8 130 Z`,
    };
  }, [selectedMonthKey, income, expenses, transactions]);

  const prevIncome = useMemo(
    () =>
      transactions
        .filter((t) => t.monthKey === prevMonthKey && t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0),
    [transactions, prevMonthKey]
  );

  const prevExpenses = useMemo(
    () =>
      transactions
        .filter((t) => t.monthKey === prevMonthKey && t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0),
    [transactions, prevMonthKey]
  );

  const incomeDeltaPct =
    prevIncome > 0 ? Math.round(((income - prevIncome) / prevIncome) * 100) : null;
  const expenseDeltaPct =
    prevExpenses > 0 ? Math.round(((expenses - prevExpenses) / prevExpenses) * 100) : null;

  const savedVsPrev = prevExpenses - expenses;
  const maxComparison = Math.max(expenses, prevExpenses, 1);
  const currentWidth = expenses > 0 ? Math.min(100, Math.round((expenses / maxComparison) * 76)) : 0;
  const prevWidth = prevExpenses > 0 ? Math.min(100, Math.round((prevExpenses / maxComparison) * 76)) : 0;

  const topExpenses = useMemo(() => {
    return transactions
      .filter((t) => t.type === 'expense' && t.monthKey === selectedMonthKey)
      .slice()
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 2);
  }, [transactions, selectedMonthKey]);

  return (
    <>
      <header className="px-page-margin pt-gutter-xl pb-gutter-md flex items-center justify-between gap-gutter-md">
        <div className="flex flex-col">
          <span className="font-label text-label-sm text-soft-lavender uppercase tracking-wider">
            Cashflow Pulse
          </span>
          <h1 className="font-headline text-headline-lg text-on-surface">Analytics</h1>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={onOpenMonthPicker}
            aria-label="Select month"
            className="inline-flex items-center gap-1 px-gutter-md py-gutter-xs rounded-full bg-surface-card border border-outline-subtle font-label text-label-sm text-on-surface-secondary hover:text-on-surface glass-card cursor-pointer transition-colors"
          >
            <span>{monthLabel}</span>
            <span className="material-symbols-outlined text-[15px]">keyboard_arrow_down</span>
          </button>
          <button
            type="button"
            onClick={onOpenCustomizer}
            aria-label="Customize theme and motion"
            className="w-8 h-8 rounded-full bg-surface-card border border-outline-subtle flex items-center justify-center text-neon-lime glass-card cursor-pointer hover:bg-surface-elevated transition-colors"
          >
            <span className="material-symbols-outlined text-title-md">palette</span>
          </button>
        </div>
      </header>

      <main className="px-page-margin flex flex-col gap-section">
        {/* Total Balance & Filter Pills */}
        <section className="flex flex-col gap-gutter-md stretch-row">
          <div className="flex items-end justify-between">
            <div>
              <span className="font-body text-body-sm text-on-surface-secondary">
                Total Balance
              </span>
              <p className="font-display text-display-lg-mobile text-on-surface tabular-nums">
                {formatINR(totalBalance, true)}
              </p>
            </div>
            <span className="px-gutter-md py-gutter-xs rounded-full bg-neon-lime-container text-on-neon-lime-container font-label text-label-sm tabular-nums">
              {transactions.length} {transactions.length === 1 ? 'Entry' : 'Entries'}
            </span>
          </div>

          <div className="flex items-center gap-gutter-sm">
            {(
              [
                { id: 'all', label: 'All Cashflow' },
                { id: 'income', label: 'Income' },
                { id: 'expense', label: 'Expenses' },
              ] as const
            ).map((btn) => {
              const active = filter === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(btn.id)}
                  className={
                    active
                      ? 'px-gutter-lg py-gutter-sm rounded-full bg-neon-lime text-on-neon-lime font-label text-label-sm transition-colors duration-state-change cursor-pointer'
                      : 'px-gutter-lg py-gutter-sm rounded-full bg-surface-card border border-outline-subtle text-on-surface-secondary font-label text-label-sm transition-colors duration-state-change glass-card cursor-pointer hover:text-on-surface'
                  }
                >
                  <span>{btn.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Financial Line Graph Card */}
        <section aria-label="Financial Line Graph">
          <article
            className="bg-surface-card border border-outline-subtle rounded-xl p-gutter-xl flex flex-col gap-gutter-md glass-card stretch-row"
            style={{ animationDelay: '60ms' }}
          >
            <div className="flex items-center justify-between">
              <span className="font-title text-title-md text-on-surface">
                6-Month Trajectory
              </span>
              <span className="font-mono text-mono-sm text-cyan tabular-nums">
                Peak: {formatINR(seriesPoints.peakIncome)}
              </span>
            </div>

            <svg
              viewBox="0 0 320 150"
              className="w-full h-40 overflow-visible"
              role="img"
              aria-label="Smooth financial comparison curve"
            >
              <defs>
                <linearGradient id="analyticsLavender" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-neon-lime, #C8B5FF)" stopOpacity="0.30" />
                  <stop offset="100%" stopColor="var(--color-neon-lime, #C8B5FF)" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="analyticsCoral" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-coral, #A5A5B5)" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="var(--color-coral, #A5A5B5)" stopOpacity="0" />
                </linearGradient>
              </defs>
              <line
                x1="0"
                y1="30"
                x2="320"
                y2="30"
                stroke="var(--color-outline-subtle, #222230)"
                strokeDasharray="4 4"
              />
              <line
                x1="0"
                y1="75"
                x2="320"
                y2="75"
                stroke="var(--color-outline-subtle, #222230)"
                strokeDasharray="4 4"
              />
              <line
                x1="0"
                y1="120"
                x2="320"
                y2="120"
                stroke="var(--color-outline-subtle, #222230)"
                strokeDasharray="4 4"
              />

              <g
                style={{
                  opacity: filter === 'expense' ? 0.18 : 1,
                  transition: 'opacity 200ms ease',
                }}
              >
                <path d={seriesPoints.incomeArea} fill="url(#analyticsLavender)" />
                <path
                  className="curve-animate"
                  d={seriesPoints.incomeLine}
                  fill="none"
                  stroke="var(--color-neon-lime, #C8B5FF)"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <circle
                  cx={seriesPoints.incomePts[5].x}
                  cy={seriesPoints.incomePts[5].y}
                  r="4.5"
                  fill="var(--color-neon-lime, #C8B5FF)"
                  stroke="var(--color-surface-card, #191923)"
                  strokeWidth="2"
                />
              </g>

              <g
                style={{
                  opacity: filter === 'income' ? 0.18 : 1,
                  transition: 'opacity 200ms ease',
                }}
              >
                <path d={seriesPoints.expenseArea} fill="url(#analyticsCoral)" />
                <path
                  className="curve-animate"
                  d={seriesPoints.expenseLine}
                  fill="none"
                  stroke="var(--color-coral, #A5A5B5)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <circle
                  cx={seriesPoints.expensePts[5].x}
                  cy={seriesPoints.expensePts[5].y}
                  r="4.5"
                  fill="var(--color-coral, #A5A5B5)"
                  stroke="var(--color-surface-card, #191923)"
                  strokeWidth="2"
                />
              </g>
            </svg>

            <div className="flex items-center justify-between font-mono text-mono-sm text-on-surface-secondary">
              {seriesPoints.months.map((m) => (
                <span key={m.month}>{m.month}</span>
              ))}
            </div>
          </article>
        </section>

        {/* Income & Expense Cards */}
        <section
          aria-label="Monthly Financial Statistics"
          className="grid grid-cols-2 gap-gutter-md"
        >
          <article
            className="bg-surface-card border border-outline-subtle rounded-xl p-gutter-lg flex flex-col gap-gutter-sm glass-card stretch-row"
            style={{ animationDelay: '110ms' }}
          >
            <div className="flex items-center justify-between">
              <span className="w-9 h-9 rounded-full bg-soft-lavender-container text-on-soft-lavender-container flex items-center justify-center">
                <span className="material-symbols-outlined text-title-md">trending_up</span>
              </span>
              <span className="font-label text-label-sm text-neon-lime tabular-nums">
                {incomeDeltaPct !== null
                  ? `${incomeDeltaPct >= 0 ? '+' : ''}${incomeDeltaPct}%`
                  : selectedShortLabel}
              </span>
            </div>
            <span className="font-body text-body-sm text-on-surface-secondary">
              Monthly Income
            </span>
            <span className="font-headline text-headline-md text-soft-lavender tabular-nums">
              {formatINR(income)}
            </span>
          </article>

          <article
            className="bg-surface-card border border-outline-subtle rounded-xl p-gutter-lg flex flex-col gap-gutter-sm glass-card stretch-row"
            style={{ animationDelay: '150ms' }}
          >
            <div className="flex items-center justify-between">
              <span className="w-9 h-9 rounded-full bg-coral-container text-on-coral-container flex items-center justify-center">
                <span className="material-symbols-outlined text-title-md">trending_down</span>
              </span>
              <span className="font-label text-label-sm text-cyan tabular-nums">
                {expenseDeltaPct !== null
                  ? `${expenseDeltaPct >= 0 ? '+' : ''}${expenseDeltaPct}%`
                  : selectedShortLabel}
              </span>
            </div>
            <span className="font-body text-body-sm text-on-surface-secondary">
              Monthly Expenses
            </span>
            <span className="font-headline text-headline-md text-coral tabular-nums">
              {formatINR(expenses)}
            </span>
          </article>
        </section>

        {/* Financial Comparison */}
        <section aria-label="Financial Comparison">
          <article
            className="bg-surface-card border border-outline-subtle rounded-xl p-gutter-xl flex flex-col gap-gutter-md glass-card stretch-row"
            style={{ animationDelay: '190ms' }}
          >
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-title-md text-on-surface">
                Monthly Comparison
              </h2>
              <span className="font-label text-label-sm text-cyan shrink-0 tabular-nums">
                {savedVsPrev >= 0 ? `Net +${formatINR(savedVsPrev)}` : `Net -${formatINR(Math.abs(savedVsPrev))}`}
              </span>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between text-body-sm">
                <span className="text-on-surface-secondary">{selectedLongName} (Selected)</span>
                <span className="text-on-surface font-label text-label-sm tabular-nums">
                  {formatINR(expenses)}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface-secondary overflow-hidden">
                <div
                  className="h-full rounded-full bg-neon-lime stretch-bar"
                  style={{ width: `${currentWidth}%`, animationDelay: '220ms' }}
                />
              </div>

              <div className="flex items-center justify-between text-body-sm pt-gutter-xs">
                <span className="text-on-surface-secondary">{prevLongName} (Previous)</span>
                <span className="text-on-surface-secondary font-label text-label-sm tabular-nums">
                  {formatINR(prevExpenses)}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface-secondary overflow-hidden">
                <div
                  className="h-full rounded-full bg-soft-lavender stretch-bar"
                  style={{ width: `${prevWidth}%`, animationDelay: '260ms' }}
                />
              </div>
            </div>
          </article>
        </section>

        {/* Top Activity Preview */}
        <section aria-label="Transaction History" className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-title-md text-on-surface">Top Activity</h2>
            <button
              type="button"
              onClick={() => onNavigate('activity')}
              className="font-label text-label-sm text-soft-lavender hover:underline cursor-pointer"
            >
              Full History
            </button>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            {topExpenses.map((tx, idx) => (
              <div
                key={tx.id}
                className="bg-surface-card border border-outline-subtle rounded-md p-gutter-lg flex items-center justify-between glass-card stretch-row"
                style={{ animationDelay: `${230 + idx * 50}ms` }}
              >
                <div className="flex items-center gap-gutter-md">
                  <span
                    className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      idx === 0
                        ? 'bg-coral-container text-on-coral-container'
                        : 'bg-soft-lavender-container text-on-soft-lavender-container'
                    }`}
                  >
                    <span className="material-symbols-outlined text-title-md">{tx.icon}</span>
                  </span>
                  <div className="flex flex-col">
                    <span className="font-title text-title-md text-on-surface">{tx.title}</span>
                    <span className="font-body text-body-sm text-on-surface-secondary">
                      {formatShortDayMonth(tx.occurredAt)} · {tx.category}
                    </span>
                  </div>
                </div>
                <span className="font-title text-title-md text-coral tabular-nums">
                  -{formatINR(tx.amount)}
                </span>
              </div>
            ))}
            {topExpenses.length === 0 && (
              <div className="bg-surface-card border border-outline-subtle rounded-md p-gutter-lg text-center glass-card">
                <p className="font-body text-body-sm text-on-surface-secondary">
                  No expenses logged yet. Add entries in Activity to see top spending.
                </p>
              </div>
            )}
          </div>
        </section>
      </main>
    </>
  );
}
