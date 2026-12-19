import type {
  AccountItem,
  BudgetAccent,
  BudgetItem,
  ExpenseCategory,
  MonthlyComparisonPoint,
  TransactionItem,
  UserProfileData,
} from '../types/finance';

export const DEFAULT_PROFILE: UserProfileData = {
  uid: 'local_preview',
  displayName: 'Expense Tracker User',
  email: '',
  primaryUpi: 'user@okaxis',
  monthlyBudget: 0,
  seededDemo: false,
};

export const DEFAULT_ACCOUNTS: AccountItem[] = [];

export const DEFAULT_BUDGETS: BudgetItem[] = [];

export const DEFAULT_TRANSACTIONS: TransactionItem[] = [];

export const BUDGET_CATEGORY_TEMPLATES: Array<{
  id: string;
  category: ExpenseCategory;
  icon: string;
  accent: BudgetAccent;
  order: number;
}> = [
  { id: 'bud_food', category: 'Food', icon: 'restaurant', accent: 'coral', order: 0 },
  { id: 'bud_shopping', category: 'Shopping', icon: 'shopping_bag', accent: 'soft-lavender', order: 1 },
  { id: 'bud_transport', category: 'Transport', icon: 'directions_car', accent: 'cyan', order: 2 },
  { id: 'bud_entertainment', category: 'Entertainment', icon: 'movie', accent: 'neon-lime', order: 3 },
  { id: 'bud_education', category: 'Education', icon: 'school', accent: 'soft-lavender', order: 4 },
  { id: 'bud_other', category: 'Other Expenses', icon: 'category', accent: 'cyan', order: 5 },
];

export const HISTORICAL_MONTHS: MonthlyComparisonPoint[] = [
  { month: 'Jul', monthKey: '2026-07', income: 0, expenses: 0 },
  { month: 'Aug', monthKey: '2026-08', income: 0, expenses: 0 },
  { month: 'Sep', monthKey: '2026-09', income: 0, expenses: 0 },
  { month: 'Oct', monthKey: '2026-10', income: 0, expenses: 0 },
  { month: 'Nov', monthKey: '2026-11', income: 0, expenses: 0 },
  { month: 'Dec', monthKey: '2026-12', income: 0, expenses: 0 },
];

export const DEFAULT_AI_SUMMARY =
  'No entries recorded yet. Add your income or expenses in Activity, then tap Refresh for an AI summary.';

export const CATEGORY_ICONS: Record<string, string> = {
  Food: 'restaurant',
  Shopping: 'shopping_bag',
  Transport: 'directions_car',
  Entertainment: 'movie',
  Education: 'school',
  'Other Expenses': 'category',
  Salary: 'account_balance',
  Income: 'payments',
};
