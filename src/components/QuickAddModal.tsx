import { useEffect, useState } from 'react';
import { CATEGORY_ICONS } from '../data/defaultData';
import type {
  AccountItem,
  ExpenseCategory,
  TransactionCategory,
  TransactionItem,
} from '../types/finance';
import {
  createSafeId,
  getTodayDateString,
  sanitizeString,
  shiftDateString,
} from '../utils/formatters';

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

function getCurrentTimeString(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function QuickAddModal({
  open,
  ownerId,
  accounts,
  onClose,
  onAddTransaction,
}: QuickAddModalProps) {
  const todayStr = getTodayDateString();
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [category, setCategory] = useState<TransactionCategory>('Food');
  const [method, setMethod] = useState<string>('UPI');
  const [accountId, setAccountId] = useState<string>(accounts[0]?.id || '');
  const [entryDate, setEntryDate] = useState<string>(todayStr);
  const [entryTime, setEntryTime] = useState<string>(() => getCurrentTimeString());

  useEffect(() => {
    if (open) {
      setEntryTime(getCurrentTimeString());
      if (!accountId && accounts[0]?.id) {
        setAccountId(accounts[0].id);
      }
    }
  }, [open, accountId, accounts]);

  if (!open) return null;

  const yesterdayStr = shiftDateString(todayStr, -1);
  const lastWeekStr = shiftDateString(todayStr, -7);
  const lastMonthStr = shiftDateString(todayStr, -30);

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

    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(entryDate) ? entryDate : todayStr;
    const clampedDate = validDate > todayStr ? todayStr : validDate;
    const [yearStr, monthStr, dayStr] = clampedDate.split('-');
    const dayNum = Math.max(1, Math.min(31, Number(dayStr) || 1));
    const monthKey = `${yearStr}-${monthStr}`;
    const validTime = /^\d{2}:\d{2}$/.test(entryTime) ? entryTime : getCurrentTimeString();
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
      occurredAt: `${clampedDate} ${validTime}`,
      dayOfMonth: dayNum,
      monthKey,
      accountId: selectedAccountId,
    };

    onAddTransaction(tx);
    setTitle('');
    setAmount('');
    setEntryDate(todayStr);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-surface/80 backdrop-blur-md flex items-end justify-center p-gutter-lg"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[88vh] overflow-y-auto bg-surface-card border border-outline rounded-xl p-gutter-xl flex flex-col gap-gutter-md glass-card"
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

        {/* Date & Time Picker (supports any past date) */}
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface-secondary">
              Entry Date &amp; Time
            </span>
            <div className="flex items-center gap-1">
              {[
                { label: 'Today', value: todayStr },
                { label: 'Yesterday', value: yesterdayStr },
                { label: '-7d', value: lastWeekStr },
                { label: '-30d', value: lastMonthStr },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setEntryDate(preset.value)}
                  className={`px-2 py-0.5 rounded-full font-label text-label-sm cursor-pointer transition-colors ${
                    entryDate === preset.value
                      ? 'bg-neon-lime-container text-on-neon-lime-container border border-neon-lime/40'
                      : 'bg-surface-secondary text-on-surface-secondary hover:text-on-surface'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-5 gap-gutter-xs">
            <input
              type="date"
              aria-label="Entry Date"
              max={todayStr}
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value || todayStr)}
              className="col-span-3 w-full bg-surface-secondary border border-outline-subtle rounded-md px-gutter-md py-gutter-sm font-mono text-mono-sm text-on-surface [color-scheme:dark]"
            />
            <input
              type="time"
              aria-label="Entry Time"
              value={entryTime}
              onChange={(e) => setEntryTime(e.target.value || '12:00')}
              className="col-span-2 w-full bg-surface-secondary border border-outline-subtle rounded-md px-gutter-md py-gutter-sm font-mono text-mono-sm text-on-surface [color-scheme:dark]"
            />
          </div>
        </div>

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
            value={accountId || accounts[0]?.id || ''}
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
