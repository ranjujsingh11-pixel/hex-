import { useState } from 'react';
import { CATEGORY_ICONS } from '../data/defaultData';
import type {
  AccountItem,
  ExpenseCategory,
  TransactionCategory,
  TransactionItem,
} from '../types/finance';
import { createSafeId, sanitizeString } from '../utils/formatters';

interface QuickAddModalProps {
  open: boolean;
  ownerId: string;
  accounts: AccountItem[];
  onClose: () => void;
  onAddTransaction: (tx: TransactionItem) => void;
}

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Food',
  'Shopping',
  'Transport',
  'Entertainment',
  'Education',
  'Other Expenses',
];

const PAYMENT_METHODS = ['UPI', 'Card', 'Bank', 'Cash'] as const;

export function QuickAddModal({
  open,
  ownerId,
  accounts,
  onClose,
  onAddTransaction,
}: QuickAddModalProps) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [category, setCategory] = useState<TransactionCategory>('Food');
  const [method, setMethod] = useState<string>('UPI');
  const [accountId, setAccountId] = useState<string>(accounts[0]?.id || '');

  if (!open) return null;

  const handleTypeChange = (nextType: 'expense' | 'income') => {
    setType(nextType);
    if (nextType === 'income') {
      setCategory('Salary');
      setMethod('Bank');
    } else {
      setCategory('Food');
      setMethod('UPI');
    }
  };

  const handleSubmit = () => {
    const cleanTitle = sanitizeString(title, 80);
    const numAmount = Number(amount);
    if (!cleanTitle || !Number.isFinite(numAmount) || numAmount <= 0) return;

    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const selectedAccountId = accountId || accounts[0]?.id || '';

    const tx: TransactionItem = {
      id: createSafeId('tx'),
      ownerId,
      title: cleanTitle,
      amount: Math.round(numAmount * 100) / 100,
      type,
      category,
      method,
      icon: CATEGORY_ICONS[category] || 'receipt_long',
      occurredAt: `2026-12-10 ${hh}:${mm}`,
      dayOfMonth: 10,
      monthKey: '2026-12',
      accountId: selectedAccountId,
    };

    onAddTransaction(tx);
    setTitle('');
    setAmount('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-surface/80 backdrop-blur-md flex items-end justify-center p-gutter-lg"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-surface-card border border-outline rounded-xl p-gutter-xl flex flex-col gap-gutter-md glass-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-headline-md text-on-surface">Quick Add</h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-surface-elevated text-on-surface-secondary flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md">close</span>
          </button>
        </div>

        {/* Income / Expense Toggle */}
        <div className="grid grid-cols-2 gap-gutter-sm">
          <button
            type="button"
            onClick={() => handleTypeChange('expense')}
            className={`py-gutter-sm rounded-full font-label text-label-sm cursor-pointer transition-colors ${
              type === 'expense'
                ? 'bg-neon-lime text-on-neon-lime'
                : 'bg-surface-secondary text-on-surface-secondary'
            }`}
          >
            Expense
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange('income')}
            className={`py-gutter-sm rounded-full font-label text-label-sm cursor-pointer transition-colors ${
              type === 'income'
                ? 'bg-neon-lime text-on-neon-lime'
                : 'bg-surface-secondary text-on-surface-secondary'
            }`}
          >
            Income
          </button>
        </div>

        <input
          type="text"
          maxLength={80}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Merchant (e.g. Blue Tokai)"
          className="w-full bg-surface-secondary border border-outline-subtle rounded-md px-gutter-lg py-gutter-md font-body text-body-md text-on-surface placeholder:text-on-surface-secondary"
        />

        <input
          type="number"
          min="1"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Amount in ₹"
          className="w-full bg-surface-secondary border border-outline-subtle rounded-md px-gutter-lg py-gutter-md font-body text-body-md text-on-surface placeholder:text-on-surface-secondary"
        />

        {type === 'expense' ? (
          <div className="flex items-center gap-gutter-xs overflow-x-auto pb-gutter-xs">
            {EXPENSE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`shrink-0 px-gutter-md py-gutter-xs rounded-full font-label text-label-sm cursor-pointer transition-colors ${
                  category === cat
                    ? 'bg-neon-lime-container text-on-neon-lime-container border border-neon-lime/40'
                    : 'bg-surface-secondary text-on-surface-secondary'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-gutter-xs">
            {(['Salary', 'Income'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`shrink-0 px-gutter-md py-gutter-xs rounded-full font-label text-label-sm cursor-pointer transition-colors ${
                  category === cat
                    ? 'bg-neon-lime-container text-on-neon-lime-container border border-neon-lime/40'
                    : 'bg-surface-secondary text-on-surface-secondary'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-4 gap-gutter-xs">
          {PAYMENT_METHODS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethod(m)}
              className={`py-gutter-xs rounded-md font-label text-label-sm cursor-pointer transition-colors ${
                method === m
                  ? 'bg-surface-elevated text-on-surface border border-outline'
                  : 'bg-surface-secondary text-on-surface-secondary'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        {accounts.length > 0 && (
          <select
            aria-label="Account"
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
            className="w-full bg-surface-secondary border border-outline-subtle rounded-md px-gutter-lg py-gutter-sm font-body text-body-sm text-on-surface"
          >
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name}
              </option>
            ))}
          </select>
        )}

        <button
          type="button"
          onClick={handleSubmit}
          className="w-full py-gutter-md rounded-full bg-neon-lime text-on-neon-lime font-label text-label-lg cursor-pointer hover:opacity-95 transition-opacity"
        >
          <span>{type === 'income' ? 'Save Income' : 'Save Expense'}</span>
        </button>
      </div>
    </div>
  );
}
