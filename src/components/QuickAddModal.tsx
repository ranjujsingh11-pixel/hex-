import { useCallback, useEffect, useMemo, useRef, useState, type TouchEvent } from 'react';
import { CATEGORY_ICONS } from '../data/defaultData';
import type {
  AccountItem,
  ExpenseCategory,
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
  'Transport',
  'Food',
  'Shopping',
  'Entertainment',
  'Education',
  'Other Expenses',
];

const SHORT_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  Transport: 'Travel',
  Food: 'Food',
  Shopping: 'Shop',
  Entertainment: 'Fun',
  Education: 'Study',
  'Other Expenses': 'Extras',
};

const PAYMENT_METHODS = ['UPI', 'Card', 'Bank', 'Cash'] as const;

const MAX_INT_DIGITS = 8;

function getCurrentTimeString(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function formatDisplayAmount(raw: string): string {
  if (!raw || raw === '0') return '0';
  const hasDot = raw.includes('.');
  const [intPartRaw, fracPart = ''] = raw.split('.');
  const intDigits = intPartRaw.replace(/^0+(?=\d)/, '') || '0';
  const formattedInt = new Intl.NumberFormat('en-IN').format(Number(intDigits));
  return hasDot ? `${formattedInt}.${fracPart}` : formattedInt;
}

function formatDateButtonLabel(dateStr: string, todayStr: string, yesterdayStr: string): string {
  if (dateStr === todayStr) return 'Today';
  if (dateStr === yesterdayStr) return 'Yesterday';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return 'Today';
  return parsed.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
}

function formatShortTimeLabel(timeStr: string): string {
  const [hhRaw, mmRaw] = timeStr.split(':');
  const hh = Number(hhRaw) || 0;
  const mm = Number(mmRaw) || 0;
  const suffix = hh >= 12 ? 'PM' : 'AM';
  const hour12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${hour12}:${String(mm).padStart(2, '0')} ${suffix}`;
}

function triggerTapHaptic(ms = 10) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // ignore unsupported vibration APIs
  }
}

export function QuickAddModal({
  open,
  ownerId,
  accounts,
  onClose,
  onAddTransaction,
}: QuickAddModalProps) {
  const todayStr = getTodayDateString();
  const yesterdayStr = shiftDateString(todayStr, -1);
  const lastWeekStr = shiftDateString(todayStr, -7);
  const lastMonthStr = shiftDateString(todayStr, -30);

  const [amountRaw, setAmountRaw] = useState('0');
  const [amountTick, setAmountTick] = useState(0);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Transport');
  const [method, setMethod] = useState<string>('UPI');
  const [accountId, setAccountId] = useState<string>(accounts[0]?.id || '');
  const [entryDate, setEntryDate] = useState<string>(todayStr);
  const [entryTime, setEntryTime] = useState<string>(() => getCurrentTimeString());

  // Lightweight inline popovers triggered by the compact controls
  const [activePanel, setActivePanel] = useState<'none' | 'date' | 'name' | 'categories' | 'more'>('none');

  // Touch drag-down to dismiss
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const dragStartYRef = useRef<number | null>(null);
  const backspaceTimerRef = useRef<number | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setEntryTime(getCurrentTimeString());
      setActivePanel('none');
      setDragOffsetY(0);
      if (!accountId && accounts[0]?.id) {
        setAccountId(accounts[0].id);
      }
    }
  }, [open, accountId, accounts]);

  useEffect(() => {
    if (activePanel === 'name') {
      const id = window.setTimeout(() => {
        nameInputRef.current?.focus();
      }, 40);
      return () => window.clearTimeout(id);
    }
  }, [activePanel]);

  const numericAmount = useMemo(() => {
    const n = Number(amountRaw);
    return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
  }, [amountRaw]);

  const canSubmit = numericAmount > 0;

  const displayAmount = useMemo(() => formatDisplayAmount(amountRaw), [amountRaw]);

  const amountSizeClass = useMemo(() => {
    const len = displayAmount.length;
    if (len >= 10) return 'text-[38px] leading-[44px]';
    if (len >= 8) return 'text-[46px] leading-[52px]';
    if (len >= 6) return 'text-[54px] leading-[60px]';
    return 'text-[64px] leading-[70px]';
  }, [displayAmount]);

  // Ensure the currently selected category is always visible in the primary 3-slot strip
  const featuredCategories = useMemo<ExpenseCategory[]>(() => {
    const defaults: ExpenseCategory[] = ['Transport', 'Food', 'Other Expenses'];
    if (defaults.includes(category)) return defaults;
    return [category, 'Food', 'Other Expenses'];
  }, [category]);

  const handleDigit = useCallback((digit: string) => {
    triggerTapHaptic(8);
    setAmountRaw((prev) => {
      if (digit === '.') {
        if (prev.includes('.')) return prev;
        return prev ? `${prev}.` : '0.';
      }
      if (prev.includes('.')) {
        const [, frac = ''] = prev.split('.');
        if (frac.length >= 2) return prev;
        return `${prev}${digit}`;
      }
      if (prev === '0') {
        return digit;
      }
      if (prev.length >= MAX_INT_DIGITS) return prev;
      return `${prev}${digit}`;
    });
    setAmountTick((t) => t + 1);
  }, []);

  const handleBackspace = useCallback(() => {
    triggerTapHaptic(8);
    setAmountRaw((prev) => {
      if (prev.length <= 1) return '0';
      const next = prev.slice(0, -1);
      return next === '' ? '0' : next;
    });
  }, []);

  const handleClearAmount = useCallback(() => {
    triggerTapHaptic(14);
    setAmountRaw('0');
  }, []);

  const handleResetAll = useCallback(() => {
    triggerTapHaptic(12);
    setAmountRaw('0');
    setTitle('');
    setCategory('Transport');
    setMethod('UPI');
    setEntryDate(todayStr);
    setEntryTime(getCurrentTimeString());
    setActivePanel('none');
  }, [todayStr]);

  const handleSubmit = useCallback(() => {
    if (numericAmount <= 0) return;

    triggerTapHaptic(16);
    const cleanTitle = sanitizeString(title, 80);
    const finalTitle = cleanTitle || category;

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
      title: finalTitle,
      amount: numericAmount,
      type: 'expense',
      category,
      method,
      icon: CATEGORY_ICONS[category] || 'receipt_long',
      occurredAt: `${clampedDate} ${validTime}`,
      dayOfMonth: dayNum,
      monthKey,
      accountId: selectedAccountId,
    };

    onAddTransaction(tx);
    setAmountRaw('0');
    setTitle('');
    setEntryDate(todayStr);
    setActivePanel('none');
    onClose();
  }, [
    numericAmount,
    title,
    category,
    entryDate,
    todayStr,
    entryTime,
    accountId,
    accounts,
    ownerId,
    method,
    onAddTransaction,
    onClose,
  ]);

  // Keyboard support on desktop/web (digits, dot, backspace, enter, escape)
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activePanel !== 'none') {
          setActivePanel('none');
        } else {
          onClose();
        }
        return;
      }
      if (activePanel === 'name' || activePanel === 'date') {
        return;
      }
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === '.') {
        e.preventDefault();
        handleDigit('.');
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Enter' && numericAmount > 0) {
        e.preventDefault();
        handleSubmit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, activePanel, handleDigit, handleBackspace, handleSubmit, numericAmount, onClose]);

  const handleTouchStartDrag = (e: TouchEvent<HTMLDivElement>) => {
    dragStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchMoveDrag = (e: TouchEvent<HTMLDivElement>) => {
    if (dragStartYRef.current === null) return;
    const delta = (e.touches[0]?.clientY ?? 0) - dragStartYRef.current;
    if (delta > 0) {
      setDragOffsetY(delta);
    }
  };

  const handleTouchEndDrag = () => {
    if (dragOffsetY > 95) {
      onClose();
    }
    setDragOffsetY(0);
    dragStartYRef.current = null;
  };

  const startBackspaceHold = () => {
    if (backspaceTimerRef.current) window.clearTimeout(backspaceTimerRef.current);
    backspaceTimerRef.current = window.setTimeout(() => {
      handleClearAmount();
      backspaceTimerRef.current = null;
    }, 520);
  };

  const endBackspaceHold = () => {
    if (backspaceTimerRef.current) {
      window.clearTimeout(backspaceTimerRef.current);
      backspaceTimerRef.current = null;
    }
  };

  if (!open) return null;

  const hasNonDefaultMeta =
    method !== 'UPI' || (accounts.length > 0 && accountId !== accounts[0]?.id);
  const dateLabel = formatDateButtonLabel(entryDate, todayStr, yesterdayStr);
  const cleanNoteLabel = sanitizeString(title, 20);
  const hasDirtyInput = amountRaw !== '0' || title.trim().length > 0 || entryDate !== todayStr;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end justify-center sheet-backdrop-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Add Expense"
    >
      <div
        className="w-full max-w-md h-[92dvh] max-h-[820px] bg-surface-secondary border-t border-x border-outline/80 rounded-t-[30px] flex flex-col justify-between overflow-hidden relative shadow-2xl sheet-slide-up select-none"
        style={
          dragOffsetY > 0
            ? { transform: `translateY(${dragOffsetY}px)`, transition: 'none' }
            : undefined
        }
        onClick={(e) => {
          e.stopPropagation();
          if (activePanel !== 'none') setActivePanel('none');
        }}
      >
        {/* Top Grab Handle & Circular Action Bar */}
        <div
          className="shrink-0 pt-2.5 px-5 flex flex-col gap-2"
          onTouchStart={handleTouchStartDrag}
          onTouchMove={handleTouchMoveDrag}
          onTouchEnd={handleTouchEndDrag}
        >
          <div className="w-10 h-1 rounded-full bg-on-surface-secondary/40 mx-auto" />

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (hasDirtyInput) {
                  handleResetAll();
                } else {
                  onClose();
                }
              }}
              aria-label={hasDirtyInput ? 'Reset entry' : 'Close'}
              title={hasDirtyInput ? 'Reset entry' : 'Close'}
              className="w-11 h-11 rounded-full bg-surface-card border border-outline/70 text-on-surface flex items-center justify-center cursor-pointer hover:bg-surface-elevated active:scale-95 transition-all"
            >
              <span className="material-symbols-outlined text-[22px]">
                {hasDirtyInput ? 'restart_alt' : 'close'}
              </span>
            </button>

            <span className="font-label text-label-sm text-on-surface-secondary/90 tracking-wide">
              Add Expense
            </span>

            <div className="relative">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActivePanel((p) => (p === 'more' ? 'none' : 'more'));
                }}
                aria-label="More options"
                aria-expanded={activePanel === 'more'}
                className="relative w-11 h-11 rounded-full bg-surface-card border border-outline/70 text-on-surface flex items-center justify-center cursor-pointer hover:bg-surface-elevated active:scale-95 transition-all"
              >
                <span className="material-symbols-outlined text-[22px]">more_vert</span>
                {hasNonDefaultMeta && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-neon-lime" />
                )}
              </button>

              {activePanel === 'more' && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute right-0 top-13 w-64 rounded-2xl bg-surface-card border border-outline p-3.5 shadow-2xl z-30 flex flex-col gap-3"
                >
                  <div className="flex flex-col gap-1.5">
                    <span className="font-label text-label-sm text-on-surface-secondary">
                      Payment Method
                    </span>
                    <div className="grid grid-cols-4 gap-1.5">
                      {PAYMENT_METHODS.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setMethod(m)}
                          className={`py-2 rounded-xl font-label text-label-sm cursor-pointer transition-colors ${
                            method === m
                              ? 'bg-neon-lime-container text-on-neon-lime-container border border-neon-lime/40'
                              : 'bg-surface-secondary text-on-surface-secondary hover:text-on-surface'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>

                  {accounts.length > 0 && (
                    <div className="flex flex-col gap-1.5">
                      <span className="font-label text-label-sm text-on-surface-secondary">
                        Account
                      </span>
                      <select
                        aria-label="Account"
                        value={accountId || accounts[0]?.id || ''}
                        onChange={(e) => setAccountId(e.target.value)}
                        className="w-full bg-surface-secondary border border-outline-subtle rounded-xl px-3 py-2 font-body text-body-sm text-on-surface"
                      >
                        {accounts.map((acc) => (
                          <option key={acc.id} value={acc.id}>
                            {acc.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="flex flex-col gap-1.5">
                    <span className="font-label text-label-sm text-on-surface-secondary">
                      Time
                    </span>
                    <input
                      type="time"
                      aria-label="Entry Time"
                      value={entryTime}
                      onChange={(e) => setEntryTime(e.target.value || getCurrentTimeString())}
                      className="w-full bg-surface-secondary border border-outline-subtle rounded-xl px-3 py-2 font-mono text-mono-sm text-on-surface [color-scheme:dark]"
                    />
                  </div>

                  <div className="h-px bg-outline-subtle" />

                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full py-2 rounded-xl bg-surface-elevated text-on-surface font-label text-label-sm cursor-pointer hover:opacity-90 transition-opacity"
                  >
                    Close Sheet
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Center Hero Amount Stage */}
        <div
          className="flex-1 min-h-0 flex flex-col items-center justify-center relative px-5"
          onTouchStart={handleTouchStartDrag}
          onTouchMove={handleTouchMoveDrag}
          onTouchEnd={handleTouchEndDrag}
        >
          <div className="w-full flex items-center justify-center relative">
            <div
              key={amountTick}
              className="flex items-start justify-center gap-1 max-w-[calc(100%-96px)] amount-pop"
            >
              <span className="font-display font-semibold text-[26px] leading-none text-on-surface-secondary mt-2.5 select-none">
                ₹
              </span>
              <span
                className={`font-display font-bold tabular-nums tracking-tight text-on-surface truncate ${amountSizeClass}`}
              >
                {displayAmount}
              </span>
            </div>

            <button
              type="button"
              onClick={handleBackspace}
              onPointerDown={startBackspaceHold}
              onPointerUp={endBackspaceHold}
              onPointerLeave={endBackspaceHold}
              onPointerCancel={endBackspaceHold}
              aria-label="Delete digit"
              title="Tap to delete · Hold to clear"
              className={`absolute right-0 w-12 h-10 rounded-xl flex items-center justify-center cursor-pointer active:scale-90 transition-all ${
                amountRaw === '0'
                  ? 'bg-surface-card/70 text-on-surface-secondary/60'
                  : 'bg-surface-elevated text-on-surface hover:bg-surface-card'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">backspace</span>
            </button>
          </div>

          <p className="mt-3 font-body text-body-sm text-on-surface-secondary/80 flex items-center gap-1.5">
            <span>{category}</span>
            <span aria-hidden="true">·</span>
            <span>{method}</span>
            <span aria-hidden="true">·</span>
            <span>{formatShortTimeLabel(entryTime)}</span>
          </p>
        </div>

        {/* Lower Thumb-Zone Dock: Metadata Row, Category Strip, Keypad */}
        <div
          className="shrink-0 px-4 pb-[max(18px,env(safe-area-inset-bottom))] flex flex-col gap-3 relative"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Floating Inline Popovers (Date / Name / All Categories) */}
          {activePanel === 'date' && (
            <div className="absolute left-4 right-4 bottom-full mb-2 rounded-2xl bg-surface-card border border-outline p-3.5 shadow-2xl z-30 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm text-on-surface-secondary">
                  Select Date
                </span>
                <button
                  type="button"
                  onClick={() => setActivePanel('none')}
                  className="text-on-surface-secondary hover:text-on-surface font-label text-label-sm cursor-pointer"
                >
                  Done
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { label: 'Today', value: todayStr },
                  { label: 'Yesterday', value: yesterdayStr },
                  { label: '-7d', value: lastWeekStr },
                  { label: '-30d', value: lastMonthStr },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setEntryDate(preset.value);
                      setActivePanel('none');
                    }}
                    className={`py-2 rounded-xl font-label text-label-sm cursor-pointer transition-colors ${
                      entryDate === preset.value
                        ? 'bg-neon-lime-container text-on-neon-lime-container border border-neon-lime/40'
                        : 'bg-surface-secondary text-on-surface-secondary hover:text-on-surface'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <input
                type="date"
                aria-label="Entry Date"
                max={todayStr}
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value || todayStr)}
                className="w-full bg-surface-secondary border border-outline-subtle rounded-xl px-3 py-2.5 font-mono text-mono-sm text-on-surface [color-scheme:dark]"
              />
            </div>
          )}

          {activePanel === 'name' && (
            <div className="absolute left-4 right-4 bottom-full mb-2 rounded-2xl bg-surface-card border border-outline p-3 shadow-2xl z-30 flex items-center gap-2">
              <input
                ref={nameInputRef}
                type="text"
                maxLength={80}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    setActivePanel('none');
                  }
                }}
                placeholder={`Optional · defaults to ${category}`}
                className="flex-1 min-w-0 bg-surface-secondary border border-outline-subtle rounded-xl px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-secondary focus:outline-none focus:border-neon-lime/60"
              />
              <button
                type="button"
                onClick={() => setActivePanel('none')}
                className="shrink-0 px-3.5 py-2.5 rounded-xl bg-neon-lime text-on-neon-lime font-label text-label-sm cursor-pointer"
              >
                Done
              </button>
            </div>
          )}

          {activePanel === 'categories' && (
            <div className="absolute left-4 right-4 bottom-full mb-2 rounded-2xl bg-surface-card border border-outline p-3.5 shadow-2xl z-30 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm text-on-surface-secondary">
                  All Categories
                </span>
                <button
                  type="button"
                  onClick={() => setActivePanel('none')}
                  className="text-on-surface-secondary hover:text-on-surface font-label text-label-sm cursor-pointer"
                >
                  Close
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {EXPENSE_CATEGORIES.map((cat) => {
                  const selected = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        triggerTapHaptic(8);
                        setCategory(cat);
                        setActivePanel('none');
                      }}
                      className={`min-h-[58px] px-2 py-2 rounded-2xl flex flex-col items-center justify-center gap-1 cursor-pointer transition-all active:scale-95 ${
                        selected
                          ? 'bg-neon-lime-container text-on-neon-lime-container border border-neon-lime/45'
                          : 'bg-surface-secondary text-on-surface-secondary border border-outline-subtle hover:text-on-surface'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        {CATEGORY_ICONS[cat] || 'category'}
                      </span>
                      <span className="font-label text-[11px] leading-tight whitespace-nowrap truncate max-w-full">
                        {cat === 'Other Expenses' ? 'Extras' : cat}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Row 1: Date & Optional Name Controls */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setActivePanel((p) => (p === 'date' ? 'none' : 'date'))}
              className={`min-h-[44px] px-4 rounded-full border flex items-center gap-2 font-label text-body-sm cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                activePanel === 'date' || entryDate !== todayStr
                  ? 'bg-neon-lime-container text-on-neon-lime-container border-neon-lime/40'
                  : 'bg-surface-card text-on-surface border-outline/80 hover:bg-surface-elevated'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">calendar_today</span>
              <span>{dateLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => setActivePanel((p) => (p === 'name' ? 'none' : 'name'))}
              className={`min-h-[44px] max-w-[60%] px-4 rounded-full border flex items-center gap-2 font-label text-body-sm cursor-pointer transition-colors ${
                activePanel === 'name' || cleanNoteLabel
                  ? 'bg-neon-lime-container text-on-neon-lime-container border-neon-lime/40'
                  : 'bg-surface-card text-on-surface-secondary border-outline/80 hover:bg-surface-elevated hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[18px] shrink-0">edit_note</span>
              <span className="truncate">{cleanNoteLabel || 'Name'}</span>
            </button>
          </div>

          {/* Row 2: Featured Category Strip + All Categories Grid Button */}
          <div className="flex items-center gap-2">
            <div className="flex-1 min-w-0 h-[48px] rounded-full bg-surface-card border border-outline/80 p-1 grid grid-cols-3 items-center">
              {featuredCategories.map((cat) => {
                const isSelected = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      triggerTapHaptic(8);
                      setCategory(cat);
                      if (activePanel === 'categories') setActivePanel('none');
                    }}
                    className={`h-full rounded-full px-2 flex items-center justify-center gap-1.5 font-label text-label-sm cursor-pointer transition-all whitespace-nowrap overflow-hidden ${
                      isSelected
                        ? 'bg-surface-elevated text-on-surface border border-outline shadow-sm'
                        : 'text-on-surface-secondary hover:text-on-surface'
                    }`}
                  >
                    <span
                      className={`material-symbols-outlined text-[18px] shrink-0 ${
                        isSelected ? 'text-neon-lime' : ''
                      }`}
                    >
                      {CATEGORY_ICONS[cat] || 'category'}
                    </span>
                    <span className="truncate">{SHORT_CATEGORY_LABELS[cat]}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setActivePanel((p) => (p === 'categories' ? 'none' : 'categories'))}
              aria-label="All categories"
              aria-expanded={activePanel === 'categories'}
              className={`shrink-0 w-[48px] h-[48px] rounded-full border flex items-center justify-center cursor-pointer active:scale-95 transition-all ${
                activePanel === 'categories'
                  ? 'bg-neon-lime-container text-on-neon-lime-container border-neon-lime/50'
                  : 'bg-surface-card text-on-surface border-outline/80 hover:bg-surface-elevated'
              }`}
            >
              <span className="material-symbols-outlined text-[22px]">grid_view</span>
            </button>
          </div>

          {/* Row 3: Tactile 4x3 Numeric Keypad */}
          <div className="grid grid-cols-3 gap-2.5 pt-0.5">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigit(digit)}
                className="h-[60px] rounded-[20px] bg-surface-card hover:bg-surface-elevated text-on-surface font-display font-semibold text-[26px] tabular-nums flex items-center justify-center cursor-pointer active:scale-[0.94] active:bg-surface-elevated transition-all border border-outline-subtle/70"
              >
                {digit}
              </button>
            ))}

            <button
              type="button"
              onClick={() => handleDigit('.')}
              aria-label="Decimal point"
              className="h-[60px] rounded-[20px] bg-surface-card hover:bg-surface-elevated text-on-surface font-display font-bold text-[28px] flex items-center justify-center cursor-pointer active:scale-[0.94] active:bg-surface-elevated transition-all border border-outline-subtle/70"
            >
              .
            </button>

            <button
              type="button"
              onClick={() => handleDigit('0')}
              className="h-[60px] rounded-[20px] bg-surface-card hover:bg-surface-elevated text-on-surface font-display font-semibold text-[26px] tabular-nums flex items-center justify-center cursor-pointer active:scale-[0.94] active:bg-surface-elevated transition-all border border-outline-subtle/70"
            >
              0
            </button>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={!canSubmit}
              aria-label="Save expense"
              className={`h-[60px] rounded-[20px] flex items-center justify-center transition-all border ${
                canSubmit
                  ? 'bg-neon-lime text-on-neon-lime border-neon-lime lime-glow cursor-pointer active:scale-[0.94] hover:opacity-95'
                  : 'bg-surface-card text-on-surface-secondary/45 border-outline-subtle/70 cursor-not-allowed'
              }`}
            >
              <span className="material-symbols-outlined text-[26px]">arrow_forward</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
