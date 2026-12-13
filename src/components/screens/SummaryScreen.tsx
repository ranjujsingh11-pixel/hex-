import { useMemo, useState } from 'react';
import type { TabId, TransactionItem } from '../../types/finance';
import type { ThemeColors } from '../../types/theme';
import { formatINR, formatINRSigned, formatTimeDisplay } from '../../utils/formatters';
import { mixHex } from '../../utils/themeUtils';
import { NexLogo } from '../NexLogo';

interface SpendingSlice {
  category: string;
  amount: number;
  pct: number;
  color: string;
}

interface SummaryScreenProps {
  monthLabel: string;
  totalBalance: number;
  income: number;
  expenses: number;
  saved: number;
  savingsRate: number;
  dailyAvgSpend: number;
  monthlyBudget: number;
  novExpenses?: number;
  aiSummary: string;
  aiLoading: boolean;
  onRefreshAiSummary: () => void;
  recentTransactions: TransactionItem[];
  allDecTransactions: TransactionItem[];
  onNavigate: (tab: TabId) => void;
  themeColors: ThemeColors;
  onOpenCustomizer: () => void;
  onReplaySplash?: () => void;
}

const CATEGORY_ORDER = [
  'Food',
  'Shopping',
  'Transport',
  'Entertainment',
  'Education',
  'Other Expenses',
] as const;

function buildPieSlicePath(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
): string {
  const x1 = cx + r * Math.cos(startAngle);
  const y1 = cy + r * Math.sin(startAngle);
  const x2 = cx + r * Math.cos(endAngle);
  const y2 = cy + r * Math.sin(endAngle);
  const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;
  return `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(
    2
  )} ${y2.toFixed(2)} Z`;
}

export function SummaryScreen({
  monthLabel,
  totalBalance,
  income,
  expenses,
  saved,
  savingsRate,
  dailyAvgSpend,
  monthlyBudget,
  novExpenses = 0,
  aiSummary,
  aiLoading,
  onRefreshAiSummary,
  recentTransactions,
  allDecTransactions,
  onNavigate,
  themeColors,
  onOpenCustomizer,
  onReplaySplash,
}: SummaryScreenProps) {
  const [hidden, setHidden] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const sliceColorMap = useMemo<Record<string, string>>(
    () => ({
      Food: themeColors.accent,
      Shopping: themeColors.secondary,
      Transport: mixHex(themeColors.accent, themeColors.surface, 0.22),
      Entertainment: mixHex(themeColors.accent, themeColors.surface, 0.44),
      Education: themeColors.coral,
      'Other Expenses': mixHex(themeColors.accent, themeColors.surface, 0.66),
    }),
    [themeColors]
  );

  const budgetUsedPct =
    monthlyBudget > 0 ? Math.min(100, Math.round((expenses / monthlyBudget) * 100)) : 0;
  const spendDeltaPct =
    novExpenses > 0 ? Math.round(((novExpenses - expenses) / novExpenses) * 100) : null;

  const pieSlices = useMemo(() => {
    const totals = new Map<string, number>();
    for (const tx of allDecTransactions) {
      if (tx.type !== 'expense') continue;
      totals.set(tx.category, (totals.get(tx.category) || 0) + tx.amount);
    }

    const raw: SpendingSlice[] = CATEGORY_ORDER.map((cat) => {
      const amt = totals.get(cat) || 0;
      return {
        category: cat,
        amount: amt,
        pct: expenses > 0 ? Math.round((amt / expenses) * 100) : 0,
        color: sliceColorMap[cat] || themeColors.accent,
      };
    }).filter((s) => s.amount > 0);

    let currentAngle = -Math.PI / 2;
    const totalVal = raw.reduce((acc, s) => acc + s.amount, 0);

    return raw.map((slice) => {
      const frac = totalVal > 0 ? slice.amount / totalVal : 0;
      const startAngle = currentAngle;
      const endAngle = currentAngle + frac * Math.PI * 2;
      currentAngle = endAngle;
      return {
        ...slice,
        frac,
        path:
          frac >= 0.9999
            ? ''
            : buildPieSlicePath(64, 64, 56, startAngle, endAngle),
      };
    });
  }, [allDecTransactions, expenses, sliceColorMap, themeColors.accent]);

  const activeSlice = useMemo(() => {
    if (!selectedCategory) return null;
    return pieSlices.find((s) => s.category === selectedCategory) || null;
  }, [pieSlices, selectedCategory]);

  return (
    <>
      <header className="px-page-margin pt-gutter-xl pb-gutter-md flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <button
            type="button"
            onClick={onReplaySplash}
            aria-label="Replay NEX startup animation"
            className="shrink-0 rounded-md p-0.5 hover:scale-105 active:scale-95 transition-transform cursor-pointer"
          >
            <NexLogo size={38} />
          </button>
          <div className="flex flex-col">
            <span className="font-label text-label-sm text-neon-lime uppercase tracking-wider">
              NEX
            </span>
            <h1 className="font-headline text-headline-lg text-on-surface">Summary</h1>
          </div>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <span className="px-gutter-md py-gutter-xs rounded-full bg-surface-card border border-outline-subtle font-label text-label-sm text-on-surface-secondary glass-card">
            {monthLabel}
          </span>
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
        {/* Net Worth & Monthly Cashflow Card */}
        <section aria-label="Monthly Summary">
          <article className="balance-card-gradient border border-outline-subtle rounded-xl p-gutter-xl flex flex-col gap-gutter-lg stretch-row">
            <div className="flex items-start justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-secondary uppercase tracking-wider">
                  Total Balance
                </span>
                <p className="font-display text-display-lg-mobile text-on-surface tabular-nums">
                  {hidden ? '₹ •••••••' : formatINR(totalBalance, true)}
                </p>
              </div>
              <button
                type="button"
                aria-label={hidden ? 'Show balance' : 'Hide balance'}
                onClick={() => setHidden((prev) => !prev)}
                className="w-9 h-9 rounded-full bg-surface-elevated text-on-surface-secondary hover:text-on-surface flex items-center justify-center transition-colors duration-state-change cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md">
                  {hidden ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-gutter-sm pt-gutter-md border-t border-outline-subtle">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-body text-body-sm text-on-surface-secondary">Income</span>
                <span className="font-title text-title-md text-neon-lime tabular-nums">
                  {hidden ? '₹ •••••' : formatINR(income)}
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-body text-body-sm text-on-surface-secondary">Expenses</span>
                <span className="font-title text-title-md text-coral tabular-nums">
                  {hidden ? '₹ •••••' : formatINR(expenses)}
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-body text-body-sm text-on-surface-secondary">Saved</span>
                <span className="font-title text-title-md text-soft-lavender tabular-nums">
                  {hidden ? '₹ •••••' : formatINR(saved)}
                </span>
              </div>
            </div>
          </article>
        </section>

        {/* AI Executive Digest */}
        <section aria-label="AI Summary Insight">
          <article className="bg-surface-card border border-outline-subtle rounded-xl p-gutter-lg flex items-center justify-between gap-gutter-md glass-card stretch-row">
            <div className="flex items-start gap-gutter-md flex-1">
              <span className="w-10 h-10 rounded-full bg-neon-lime-container text-on-neon-lime-container flex items-center justify-center shrink-0">
                <span
                  className="material-symbols-outlined text-title-md"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  auto_awesome
                </span>
              </span>
              <div className="flex flex-col gap-gutter-xs flex-1">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-label text-label-sm text-neon-lime">
                    AI Monthly Summary
                  </span>
                  <button
                    type="button"
                    onClick={onRefreshAiSummary}
                    disabled={aiLoading}
                    aria-label="Refresh AI Monthly Summary"
                    className="font-label text-label-sm text-on-surface-secondary hover:text-neon-lime transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {aiLoading ? 'Analyzing…' : 'Refresh'}
                  </button>
                </div>
                <p className="font-body text-body-md text-on-surface text-pretty">
                  {aiSummary}
                </p>
              </div>
            </div>
          </article>
        </section>

        {/* Key Ratios */}
        <section aria-label="Key Financial Ratios" className="grid grid-cols-2 gap-gutter-md">
          <article
            className="bg-surface-card border border-outline-subtle rounded-xl p-gutter-lg flex flex-col gap-gutter-sm glass-card stretch-row"
            style={{ animationDelay: '90ms' }}
          >
            <span className="font-body text-body-sm text-on-surface-secondary">Savings Rate</span>
            <span className="font-headline text-headline-lg text-neon-lime tabular-nums">
              {savingsRate.toFixed(1)}%
            </span>
            <span className="font-body text-body-sm text-on-surface-secondary">
              {spendDeltaPct !== null
                ? spendDeltaPct >= 0
                  ? `+${spendDeltaPct}% less vs Nov`
                  : `${Math.abs(spendDeltaPct)}% more vs Nov`
                : expenses === 0 && income === 0
                ? 'Start adding entries'
                : 'Current month'}
            </span>
          </article>
          <article
            className="bg-surface-card border border-outline-subtle rounded-xl p-gutter-lg flex flex-col gap-gutter-sm glass-card stretch-row"
            style={{ animationDelay: '130ms' }}
          >
            <span className="font-body text-body-sm text-on-surface-secondary">
              Daily Avg Spend
            </span>
            <span className="font-headline text-headline-lg text-on-surface tabular-nums">
              {formatINR(dailyAvgSpend)}
            </span>
            <span className="font-body text-body-sm text-on-surface-secondary">
              {expenses === 0 ? 'No spend logged' : 'Avg per day'}
            </span>
          </article>
        </section>

        {/* Spending Breakdown Pie Chart Card */}
        <section aria-label="Spending Breakdown Pie Chart">
          <article
            className="bg-surface-card border border-outline-subtle rounded-xl p-gutter-xl flex flex-col gap-gutter-lg glass-card stretch-row"
            style={{ animationDelay: '170ms' }}
          >
            <div className="flex items-center justify-between gap-gutter-sm">
              <div>
                <h2 className="font-headline text-title-md text-on-surface">
                  Spending Breakdown
                </h2>
                <p className="font-body text-body-sm text-on-surface-secondary tabular-nums">
                  {hidden ? '₹ •••••' : formatINR(expenses)} of{' '}
                  {hidden ? '₹ •••••' : formatINR(monthlyBudget)} budget
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('budget')}
                className="px-gutter-md py-gutter-xs rounded-full bg-neon-lime-container text-on-neon-lime-container font-label text-label-sm tabular-nums hover:opacity-90 transition-opacity cursor-pointer shrink-0"
              >
                {monthlyBudget > 0 ? `${budgetUsedPct}% Used` : 'Set Budget'}
              </button>
            </div>

            <div className="flex items-center gap-gutter-lg">
              {/* Interactive SVG Pie Chart */}
              <div className="relative shrink-0 w-32 h-32 flex items-center justify-center stretch-pie" style={{ animationDelay: '210ms' }}>
                <svg
                  viewBox="0 0 128 128"
                  className="w-32 h-32 overflow-visible"
                  role="img"
                  aria-label="Spending breakdown by category pie chart"
                >
                  {pieSlices.length === 0 ? (
                    <circle
                      cx="64"
                      cy="64"
                      r="56"
                      fill="var(--color-surface-elevated, #222230)"
                      stroke="var(--color-outline, #302F3A)"
                      strokeWidth="1.5"
                    />
                  ) : (
                    pieSlices.map((slice) => {
                      const isSelected = selectedCategory === slice.category;
                      const dimmed = selectedCategory !== null && !isSelected;
                      if (slice.frac >= 0.9999) {
                        return (
                          <circle
                            key={slice.category}
                            cx="64"
                            cy="64"
                            r="56"
                            fill={slice.color}
                            stroke="var(--color-surface-card, #191923)"
                            strokeWidth="1.5"
                            className="cursor-pointer transition-opacity duration-state-change"
                            onClick={() =>
                              setSelectedCategory((prev) =>
                                prev === slice.category ? null : slice.category
                              )
                            }
                          />
                        );
                      }
                      return (
                        <path
                          key={slice.category}
                          d={slice.path}
                          fill={slice.color}
                          stroke="var(--color-surface-card, #191923)"
                          strokeWidth="1.5"
                          style={{
                            transform: isSelected ? 'scale(1.05)' : 'scale(1)',
                            transformOrigin: '64px 64px',
                            opacity: dimmed ? 0.35 : 1,
                            transition: 'transform 180ms ease, opacity 180ms ease',
                          }}
                          className="cursor-pointer"
                          onClick={() =>
                            setSelectedCategory((prev) =>
                              prev === slice.category ? null : slice.category
                            )
                          }
                        />
                      );
                    })
                  )}
                </svg>
              </div>

              {/* Category Legend */}
              <div className="flex-1 flex flex-col gap-gutter-xs min-w-0">
                {pieSlices.length === 0 ? (
                  <p className="font-body text-body-sm text-on-surface-secondary">
                    No expenses logged this month.
                  </p>
                ) : (
                  pieSlices.map((slice) => {
                    const isSelected = selectedCategory === slice.category;
                    return (
                      <button
                        key={slice.category}
                        type="button"
                        onClick={() =>
                          setSelectedCategory((prev) =>
                            prev === slice.category ? null : slice.category
                          )
                        }
                        className={`w-full flex items-center justify-between gap-gutter-sm px-gutter-sm py-0.5 rounded-sm text-left transition-colors cursor-pointer ${
                          isSelected ? 'bg-surface-elevated' : 'hover:bg-surface-elevated/50'
                        }`}
                      >
                        <div className="flex items-center gap-gutter-sm min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: slice.color }}
                          />
                          <span className="font-body text-body-sm text-on-surface truncate">
                            {slice.category === 'Other Expenses' ? 'Other' : slice.category}
                          </span>
                        </div>
                        <span className="font-mono text-mono-sm text-on-surface-secondary tabular-nums shrink-0">
                          {slice.pct}%
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {activeSlice ? (
              <div className="flex items-center justify-between pt-gutter-sm border-t border-outline-subtle font-body text-body-sm">
                <span className="text-on-surface-secondary">{activeSlice.category}</span>
                <span className="text-neon-lime font-label text-label-sm tabular-nums">
                  {hidden ? '₹ •••••' : formatINR(activeSlice.amount)} ({activeSlice.pct}%)
                </span>
              </div>
            ) : (
              <div className="flex items-center justify-between pt-gutter-sm border-t border-outline-subtle font-body text-body-sm">
                <span className="text-on-surface-secondary">Top Category</span>
                <span className="text-neon-lime font-label text-label-sm tabular-nums">
                  {pieSlices[0]
                    ? `${pieSlices[0].category} · ${
                        hidden ? '₹ •••••' : formatINR(pieSlices[0].amount)
                      }`
                    : '—'}
                </span>
              </div>
            )}
          </article>
        </section>

        {/* Recent Activity Preview */}
        <section aria-label="Recent Activity" className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-title-md text-on-surface">Latest Activity</h2>
            <button
              type="button"
              onClick={() => onNavigate('activity')}
              className="font-label text-label-sm text-neon-lime hover:underline cursor-pointer"
            >
              View all
            </button>
          </div>
          <div className="flex flex-col gap-gutter-sm">
            {recentTransactions.slice(0, 2).map((tx) => {
              const isIncome = tx.type === 'income';
              return (
                <div
                  key={tx.id}
                  className="bg-surface-card border border-outline-subtle rounded-md p-gutter-lg flex items-center justify-between glass-card stretch-row"
                >
                  <div className="flex items-center gap-gutter-md">
                    <span
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                        isIncome
                          ? 'bg-neon-lime-container text-on-neon-lime-container'
                          : 'bg-coral-container text-on-coral-container'
                      }`}
                    >
                      <span className="material-symbols-outlined text-title-md">
                        {tx.icon === 'restaurant' ? 'shopping_bag' : tx.icon}
                      </span>
                    </span>
                    <div className="flex flex-col">
                      <span className="font-title text-title-md text-on-surface">{tx.title}</span>
                      <span className="font-body text-body-sm text-on-surface-secondary">
                        {formatTimeDisplay(tx.occurredAt)}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`font-title text-title-md tabular-nums ${
                      isIncome ? 'text-neon-lime' : 'text-coral'
                    }`}
                  >
                    {formatINRSigned(tx.amount, tx.type)}
                  </span>
                </div>
              );
            })}
            {recentTransactions.length === 0 && (
              <div className="bg-surface-card border border-outline-subtle rounded-md p-gutter-lg text-center glass-card">
                <p className="font-body text-body-sm text-on-surface-secondary">
                  No transactions yet. Add your first expense in Activity.
                </p>
              </div>
            )}
          </div>
        </section>
      </main>
    </>
  );
}
