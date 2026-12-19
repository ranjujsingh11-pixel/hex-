import { useState } from 'react';
import { BUDGET_CATEGORY_TEMPLATES } from '../../data/defaultData';
import type { BudgetAccent, BudgetItem, ExpenseCategory, TransactionItem } from '../../types/finance';
import { formatINR } from '../../utils/formatters';

interface BudgetScreenProps {
  monthLabel: string;
  selectedMonthKey: string;
  ownerId: string;
  monthlyBudget: number;
  budgets: BudgetItem[];
  transactions: TransactionItem[];
  onOpenMonthPicker: () => void;
  onUpdateMonthlyBudget: (newLimit: number) => void;
  onUpdateCategoryBudget: (budget: BudgetItem, newLimit: number) => void;
  onDeleteCategoryBudget: (budgetId: string) => void;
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
  selectedMonthKey,
  ownerId,
  monthlyBudget,
  budgets,
  transactions,
  onOpenMonthPicker,
  onUpdateMonthlyBudget,
  onUpdateCategoryBudget,
  onDeleteCategoryBudget,
  onOpenCustomizer,
}: BudgetScreenProps) {
  const [editingMonthly, setEditingMonthly] = useState(false);
  const [monthlyInput, setMonthlyInput] = useState(String(monthlyBudget));
  const [editingBudget, setEditingBudget] = useState<BudgetItem | null>(null);
  const [categoryInput, setCategoryInput] = useState('');

  const [addingCategoryOpen, setAddingCategoryOpen] = useState(false);
  const [selectedNewCat, setSelectedNewCat] = useState<ExpenseCategory>('Food');
  const [newCatLimit, setNewCatLimit] = useState('');

  const decExpenses = transactions.filter(
    (t) => t.type === 'expense' && t.monthKey === selectedMonthKey
  );
  const totalSpent = decExpenses.reduce((sum, t) => sum + t.amount, 0);
  const spentPct =
    monthlyBudget > 0 ? Math.min(100, Math.round((totalSpent / monthlyBudget) * 100)) : 0;
  const remaining = Math.max(0, monthlyBudget - totalSpent);

  const availableTemplates = BUDGET_CATEGORY_TEMPLATES.filter(
    (tpl) => !budgets.some((b) => b.category === tpl.category)
  );

  const openMonthlyEditor = () => {
    setMonthlyInput(monthlyBudget > 0 ? String(monthlyBudget) : '');
    setEditingMonthly(true);
  };

  const handleSaveMonthly = () => {
    const val = monthlyInput.trim() === '' ? 0 : Number(monthlyInput);
    if (Number.isFinite(val) && val >= 0) {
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

  const openAddCategoryModal = () => {
    if (availableTemplates.length > 0) {
      setSelectedNewCat(availableTemplates[0].category);
    }
    setNewCatLimit('');
    setAddingCategoryOpen(true);
  };

  const handleCreateCategoryBudget = () => {
    const val = Number(newCatLimit);
    if (!Number.isFinite(val) || val <= 0) return;
    const tpl =
      BUDGET_CATEGORY_TEMPLATES.find((t) => t.category === selectedNewCat) ||
      BUDGET_CATEGORY_TEMPLATES[0];

    const item: BudgetItem = {
      id: tpl.id,
      ownerId,
      category: tpl.category,
      limit: Math.round(val),
      icon: tpl.icon,
      accent: tpl.accent,
      order: tpl.order,
    };
    onUpdateCategoryBudget(item, Math.round(val));
    setNewCatLimit('');
    setAddingCategoryOpen(false);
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
          <button
            type="button"
            onClick={onOpenMonthPicker}
            aria-label="Select month"
            className="inline-flex items-center gap-1 px-gutter-md py-gutter-xs rounded-full bg-surface-card border border-outline-subtle font-label text-label-sm text-soft-lavender hover:opacity-90 shrink-0 glass-card cursor-pointer transition-opacity"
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
                  {monthlyBudget > 0 ? `${spentPct}% Spent` : 'Tap to Set'}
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
            {availableTemplates.length > 0 && (
              <button
                type="button"
                onClick={openAddCategoryModal}
                className="font-label text-label-sm text-neon-lime hover:underline cursor-pointer"
              >
                + Add Budget
              </button>
            )}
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

            {budgets.length === 0 && (
              <div className="bg-surface-card border border-outline-subtle rounded-xl p-gutter-xl text-center flex flex-col items-center gap-gutter-md glass-card">
                <p className="font-body text-body-md text-on-surface-secondary">
                  No category budgets set yet. Create budgets for the categories you want to track.
                </p>
                <button
                  type="button"
                  onClick={openAddCategoryModal}
                  className="px-gutter-lg py-gutter-sm rounded-full bg-neon-lime text-on-neon-lime font-label text-label-sm cursor-pointer hover:opacity-90 transition-opacity"
                >
                  + Add Category Budget
                </button>
              </div>
            )}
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
                Set Monthly Budget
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
              min="0"
              value={monthlyInput}
              onChange={(e) => setMonthlyInput(e.target.value)}
              placeholder="Monthly limit in ₹ (e.g. 25000)"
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

      {/* Add Category Budget Modal */}
      {addingCategoryOpen && (
        <div
          className="fixed inset-0 z-50 bg-surface/80 backdrop-blur-md flex items-end justify-center p-gutter-lg"
          onClick={() => setAddingCategoryOpen(false)}
        >
          <div
            className="w-full max-w-md bg-surface-card border border-outline rounded-xl p-gutter-xl flex flex-col gap-gutter-md glass-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">
                Add Category Budget
              </h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setAddingCategoryOpen(false)}
                className="w-8 h-8 rounded-full bg-surface-elevated text-on-surface-secondary flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-gutter-xs">
              {availableTemplates.map((tpl) => (
                <button
                  key={tpl.category}
                  type="button"
                  onClick={() => setSelectedNewCat(tpl.category)}
                  className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-sm cursor-pointer transition-colors ${
                    selectedNewCat === tpl.category
                      ? 'bg-neon-lime text-on-neon-lime'
                      : 'bg-surface-secondary text-on-surface-secondary hover:text-on-surface'
                  }`}
                >
                  {tpl.category}
                </button>
              ))}
            </div>

            <input
              type="number"
              min="1"
              value={newCatLimit}
              onChange={(e) => setNewCatLimit(e.target.value)}
              placeholder="Category limit in ₹"
              className="w-full bg-surface-secondary border border-outline-subtle rounded-md px-gutter-lg py-gutter-md font-body text-body-md text-on-surface placeholder:text-on-surface-secondary"
            />
            <button
              type="button"
              onClick={handleCreateCategoryBudget}
              className="w-full py-gutter-md rounded-full bg-neon-lime text-on-neon-lime font-label text-label-lg cursor-pointer"
            >
              Add Category Budget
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
            <div className="grid grid-cols-2 gap-gutter-sm">
              <button
                type="button"
                onClick={() => {
                  onDeleteCategoryBudget(editingBudget.id);
                  setEditingBudget(null);
                }}
                className="w-full py-gutter-md rounded-full bg-surface-elevated text-on-surface font-label text-label-lg cursor-pointer"
              >
                Remove
              </button>
              <button
                type="button"
                onClick={handleSaveCategory}
                className="w-full py-gutter-md rounded-full bg-neon-lime text-on-neon-lime font-label text-label-lg cursor-pointer"
              >
                Save Limit
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
