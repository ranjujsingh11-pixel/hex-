import { useState } from 'react';
import type { BudgetAccent, BudgetItem, TransactionItem } from '../../types/finance';
import { formatINR } from '../../utils/formatters';

interface BudgetScreenProps {
  monthLabel: string;
  monthlyBudget: number;
  budgets: BudgetItem[];
  transactions: TransactionItem[];
  onUpdateMonthlyBudget: (newLimit: number) => void;
  onUpdateCategoryBudget: (budget: BudgetItem, newLimit: number) => void;
  onOpenCustomizer: () => void;
}

const ACCENT_STYLES: Record<
  BudgetAccent,
  { container: string; text: string; bar: string }
> = {
  coral: {
    container: 'bg-coral-container text-on-coral-container',
    text: 'text-coral',
    bar: 'bg-coral',
  },
  'soft-lavender': {
    container: 'bg-soft-lavender-container text-on-soft-lavender-container',
    text: 'text-soft-lavender',
    bar: 'bg-soft-lavender',
  },
  cyan: {
    container: 'bg-cyan-container text-on-cyan-container',
    text: 'text-cyan',
    bar: 'bg-cyan',
  },
  'neon-lime': {
    container: 'bg-neon-lime-container text-on-neon-lime-container',
    text: 'text-neon-lime',
    bar: 'bg-neon-lime',
  },
};

export function BudgetScreen({
  monthLabel,
  monthlyBudget,
  budgets,
  transactions,
  onUpdateMonthlyBudget,
  onUpdateCategoryBudget,
  onOpenCustomizer,
}: BudgetScreenProps) {
  const [editingMonthly, setEditingMonthly] = useState(false);
  const [monthlyInput, setMonthlyInput] = useState(String(monthlyBudget));
  const [editingBudget, setEditingBudget] = useState<BudgetItem | null>(null);
  const [categoryInput, setCategoryInput] = useState('');

  const decExpenses = transactions.filter(
    (t) => t.type === 'expense' && t.monthKey === '2026-12'
  );
  const totalSpent = decExpenses.reduce((sum, t) => sum + t.amount, 0);
  const spentPct =
    monthlyBudget > 0 ? Math.min(100, Math.round((totalSpent / monthlyBudget) * 100)) : 0;
  const remaining = Math.max(0, monthlyBudget - totalSpent);

  const openMonthlyEditor = () => {
    setMonthlyInput(String(monthlyBudget));
    setEditingMonthly(true);
  };

  const handleSaveMonthly = () => {
    const val = Number(monthlyInput);
    if (Number.isFinite(val) && val > 0) {
      onUpdateMonthlyBudget(Math.round(val));
      setEditingMonthly(false);
    }
  };

  const openCategoryEditor = (b: BudgetItem) => {
    setEditingBudget(b);
    setCategoryInput(String(b.limit));
  };

  const handleSaveCategory = () => {
    if (!editingBudget) return;
    const val = Number(categoryInput);
    if (Number.isFinite(val) && val > 0) {
      onUpdateCategoryBudget(editingBudget, Math.round(val));
      setEditingBudget(null);
    }
  };

  return (
    <>
      <header className="px-page-margin pt-gutter-xl pb-gutter-md flex items-center justify-between gap-gutter-md">
        <div className="flex flex-col">
          <span className="font-label text-label-sm text-neon-lime uppercase tracking-wider">
            Spending Limits
          </span>
          <h1 className="font-headline text-headline-lg text-on-surface">Budget</h1>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <span className="px-gutter-md py-gutter-xs rounded-full bg-surface-card border border-outline-subtle font-label text-label-sm text-soft-lavender shrink-0 glass-card">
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
        {/* Monthly Budget Summary Card */}
        <section aria-label="Monthly Budget">
          <button
            type="button"
            onClick={openMonthlyEditor}
            className="block w-full text-left cursor-pointer"
          >
            <article className="bg-surface-card border border-outline-subtle rounded-xl p-gutter-xl flex flex-col gap-gutter-md glass-card hover:bg-surface-elevated transition-colors stretch-row">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-body text-body-sm text-on-surface-secondary">
                    Total Monthly Budget
                  </span>
                  <p className="font-display text-display-lg-mobile text-on-surface tabular-nums">
                    {formatINR(monthlyBudget)}
                  </p>
                </div>
                <span className="px-gutter-md py-gutter-xs rounded-full bg-neon-lime-container text-on-neon-lime-container font-label text-label-sm tabular-nums">
                  {spentPct}% Spent
                </span>
              </div>

              <div className="w-full h-3 rounded-full bg-surface-secondary overflow-hidden">
                <div
                  className="h-full rounded-full bg-neon-lime stretch-bar"
                  style={{ width: `${spentPct}%` }}
                />
              </div>

              <div className="flex items-center justify-between font-body text-body-sm">
                <span className="text-coral tabular-nums">Spent: {formatINR(totalSpent)}</span>
                <span className="text-neon-lime tabular-nums">
                  Remaining: {formatINR(remaining)}
                </span>
              </div>
            </article>
          </button>
        </section>

        {/* Category Budgets */}
        <section aria-label="Category Budgets" className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-title-md text-on-surface">Category Budgets</h2>
            <span className="font-body text-body-sm text-on-surface-secondary">
              Tap to adjust
            </span>
          </div>

          <div className="flex flex-col gap-gutter-md">
            {budgets.map((b, idx) => {
              const spent = decExpenses
                .filter((t) => t.category === b.category)
                .reduce((acc, t) => acc + t.amount, 0);
              const left = Math.max(0, b.limit - spent);
              const pct = b.limit > 0 ? Math.min(100, Math.round((spent / b.limit) * 100)) : 0;
              const style = ACCENT_STYLES[b.accent] || ACCENT_STYLES.cyan;

              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => openCategoryEditor(b)}
                  className="w-full text-left cursor-pointer"
                >
                  <article
                    className="bg-surface-card border border-outline-subtle rounded-xl p-gutter-lg flex flex-col gap-gutter-sm glass-card hover:bg-surface-elevated transition-colors stretch-row"
                    style={{ animationDelay: `${70 + idx * 50}ms` }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-gutter-md">
                        <span
                          className={`w-10 h-10 rounded-full flex items-center justify-center ${style.container}`}
                        >
                          <span className="material-symbols-outlined text-title-md">{b.icon}</span>
                        </span>
                        <div>
                          <h3 className="font-title text-title-md text-on-surface">{b.category}</h3>
                          <span className="font-body text-body-sm text-on-surface-secondary tabular-nums">
                            {formatINR(spent)} of {formatINR(b.limit)}
                          </span>
                        </div>
                      </div>
                      <span className={`font-label text-label-sm tabular-nums ${style.text}`}>
                        {spent > b.limit
                          ? `${formatINR(spent - b.limit)} over`
                          : `${formatINR(left)} left`}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-surface-secondary overflow-hidden">
                      <div
                        className={`h-full rounded-full stretch-bar ${style.bar}`}
                        style={{ width: `${pct}%`, animationDelay: `${120 + idx * 50}ms` }}
                      />
                    </div>
                  </article>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      {/* Edit Monthly Budget Modal */}
      {editingMonthly && (
        <div
          className="fixed inset-0 z-50 bg-surface/80 backdrop-blur-md flex items-end justify-center p-gutter-lg"
          onClick={() => setEditingMonthly(false)}
        >
          <div
            className="w-full max-w-md bg-surface-card border border-outline rounded-xl p-gutter-xl flex flex-col gap-gutter-md glass-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">
                Edit Monthly Budget
              </h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setEditingMonthly(false)}
                className="w-8 h-8 rounded-full bg-surface-elevated text-on-surface-secondary flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </div>
            <input
              type="number"
              min="1"
              value={monthlyInput}
              onChange={(e) => setMonthlyInput(e.target.value)}
              placeholder="Monthly limit in ₹"
              className="w-full bg-surface-secondary border border-outline-subtle rounded-md px-gutter-lg py-gutter-md font-body text-body-md text-on-surface placeholder:text-on-surface-secondary"
            />
            <button
              type="button"
              onClick={handleSaveMonthly}
              className="w-full py-gutter-md rounded-full bg-neon-lime text-on-neon-lime font-label text-label-lg cursor-pointer"
            >
              Save Budget Limit
            </button>
          </div>
        </div>
      )}

      {/* Edit Category Budget Modal */}
      {editingBudget && (
        <div
          className="fixed inset-0 z-50 bg-surface/80 backdrop-blur-md flex items-end justify-center p-gutter-lg"
          onClick={() => setEditingBudget(null)}
        >
          <div
            className="w-full max-w-md bg-surface-card border border-outline rounded-xl p-gutter-xl flex flex-col gap-gutter-md glass-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">
                {editingBudget.category} Limit
              </h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setEditingBudget(null)}
                className="w-8 h-8 rounded-full bg-surface-elevated text-on-surface-secondary flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </div>
            <input
              type="number"
              min="1"
              value={categoryInput}
              onChange={(e) => setCategoryInput(e.target.value)}
              placeholder="Category limit in ₹"
              className="w-full bg-surface-secondary border border-outline-subtle rounded-md px-gutter-lg py-gutter-md font-body text-body-md text-on-surface placeholder:text-on-surface-secondary"
            />
            <button
              type="button"
              onClick={handleSaveCategory}
              className="w-full py-gutter-md rounded-full bg-neon-lime text-on-neon-lime font-label text-label-lg cursor-pointer"
            >
              Update Category Limit
            </button>
          </div>
        </div>
      )}
    </>
  );
}
