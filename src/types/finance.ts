export type TabId = 'activity' | 'summary' | 'budget' | 'analytics' | 'accounts';

export type AccountKind = 'bank' | 'card' | 'wallet';

export type ExpenseCategory =
  | 'Food'
  | 'Shopping'
  | 'Transport'
  | 'Entertainment'
  | 'Education'
  | 'Other Expenses';

export type TransactionCategory = ExpenseCategory | 'Salary' | 'Income';

export type BudgetAccent = 'coral' | 'soft-lavender' | 'cyan' | 'neon-lime';

export interface UserProfileData {
  uid: string;
  displayName: string;
  email: string;
  primaryUpi: string;
  monthlyBudget: number;
  seededDemo: boolean;
}

export interface AccountItem {
  id: string;
  ownerId: string;
  name: string;
  kind: AccountKind;
  lastFour: string;
  subtitle: string;
  balance: number;
  isPrimary: boolean;
  icon: string;
}

export interface TransactionItem {
  id: string;
  ownerId: string;
  title: string;
  amount: number;
  type: 'income' | 'expense';
  category: TransactionCategory;
  method: string;
  icon: string;
  occurredAt: string;
  dayOfMonth: number;
  monthKey: string;
  accountId: string;
}

export interface BudgetItem {
  id: string;
  ownerId: string;
  category: ExpenseCategory;
  limit: number;
  icon: string;
  accent: BudgetAccent;
  order: number;
}

export interface MonthlyComparisonPoint {
  month: string;
  monthKey: string;
  income: number;
  expenses: number;
}
