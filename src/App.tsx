import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from './lib/firebase';
import { AppUpdateModal } from './components/AppUpdateModal';
import { BottomNav } from './components/BottomNav';
import { MonthPickerModal } from './components/MonthPickerModal';
import { QuickAddModal } from './components/QuickAddModal';
import { SnowBank } from './components/SnowBank';
import { SplashScreen } from './components/SplashScreen';
import { ThemeCustomizerModal } from './components/ThemeCustomizerModal';
import { WinterOverlay } from './components/WinterOverlay';
import { AccountsScreen } from './components/screens/AccountsScreen';
import { ActivityScreen } from './components/screens/ActivityScreen';
import { AnalyticsScreen } from './components/screens/AnalyticsScreen';
import { BudgetScreen } from './components/screens/BudgetScreen';
import { SummaryScreen } from './components/screens/SummaryScreen';
import {
  DEFAULT_ACCOUNTS,
  DEFAULT_BUDGETS,
  DEFAULT_PROFILE,
  DEFAULT_TRANSACTIONS,
} from './data/defaultData';
import {
  createAccountInFirestore,
  createTransactionInFirestore,
  deleteAccountInFirestore,
  deleteBudgetFromFirestore,
  deleteTransactionInFirestore,
  ensureUserProfile,
  subscribeUserCollections,
  updateAccountBalanceInFirestore,
  updateBudgetLimitInFirestore,
  updateUserProfileSettings,
} from './services/financeService';
import {
  checkForAppUpdate,
  isUpdateSnoozed,
  snoozeUpdateTag,
  type AppUpdateInfo,
} from './services/updateService';
import type {
  AccountItem,
  BudgetItem,
  TabId,
  TransactionItem,
  UserProfileData,
} from './types/finance';
import type { ThemeConfig } from './types/theme';
import {
  formatMonthLabel,
  formatMonthShort,
  getCurrentMonthKey,
  shiftMonthKey,
} from './utils/formatters';
import {
  applyThemeToDocument,
  DEFAULT_THEME,
  loadSavedTheme,
  saveTheme,
} from './utils/themeUtils';

const LOCAL_LEDGER_KEY = 'nex_local_ledger_v1';

interface LocalLedgerState {
  profile: UserProfileData;
  accounts: AccountItem[];
  budgets: BudgetItem[];
  transactions: TransactionItem[];
}

function loadLocalLedger(): LocalLedgerState {
  try {
    const raw = window.localStorage.getItem(LOCAL_LEDGER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalLedgerState>;
      return {
        profile: parsed.profile ? { ...DEFAULT_PROFILE, ...parsed.profile } : DEFAULT_PROFILE,
        accounts: Array.isArray(parsed.accounts) ? parsed.accounts : DEFAULT_ACCOUNTS,
        budgets: Array.isArray(parsed.budgets) ? parsed.budgets : DEFAULT_BUDGETS,
        transactions: Array.isArray(parsed.transactions) ? parsed.transactions : DEFAULT_TRANSACTIONS,
      };
    }
  } catch {
    // ignore corrupted local storage
  }
  return {
    profile: DEFAULT_PROFILE,
    accounts: DEFAULT_ACCOUNTS,
    budgets: DEFAULT_BUDGETS,
    transactions: DEFAULT_TRANSACTIONS,
  };
}

export default function App() {
  const initialLocal = useMemo(() => loadLocalLedger(), []);
  const [activeTab, setActiveTab] = useState<TabId>('activity');
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeConfig>(() => loadSavedTheme());
  const [animReplayKey, setAnimReplayKey] = useState(0);
  const [showSplash, setShowSplash] = useState(true);
  const [splashKey, setSplashKey] = useState(0);
  const currentMonthKey = useMemo(() => getCurrentMonthKey(), []);
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(currentMonthKey);
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [activityPeriodMode, setActivityPeriodMode] = useState<'this_month' | 'all'>('this_month');
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  // Firebase Auth State (passive observer only; no sign-in UI)
  const [user, setUser] = useState<User | null>(null);

  // Shake-to-shatter snow state
  const [snowShatterKey, setSnowShatterKey] = useState(0);
  const [snowShattering, setSnowShattering] = useState(false);
  const lastShakeAtRef = useRef(0);
  const shatterTimerRef = useRef<number | null>(null);

  // Ledger State (starts clean at zero; persisted locally when signed out)
  const [profile, setProfile] = useState<UserProfileData>(initialLocal.profile);
  const [accounts, setAccounts] = useState<AccountItem[]>(initialLocal.accounts);
  const [budgets, setBudgets] = useState<BudgetItem[]>(initialLocal.budgets);
  const [transactions, setTransactions] = useState<TransactionItem[]>(initialLocal.transactions);

  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // App Update State
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(null);
  const [updateChecking, setUpdateChecking] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const autoPromptedTagRef = useRef<string | null>(null);

  const handleCheckUpdate = useCallback(async (repo?: string) => {
    setUpdateChecking(true);
    setUpdateError(null);
    try {
      const info = await checkForAppUpdate(repo);
      setUpdateInfo(info);
    } catch (err) {
      setUpdateError(err instanceof Error ? err.message : 'Unable to check for updates.');
    } finally {
      setUpdateChecking(false);
    }
  }, []);

  useEffect(() => {
    checkForAppUpdate()
      .then((info) => setUpdateInfo(info))
      .catch(() => {
        // Silent background check
      });
  }, []);

  // Auto-notify once after splash finishes when a newer release is found and not snoozed
  useEffect(() => {
    if (showSplash || !updateInfo?.hasUpdate || !updateInfo.latestTag) return;
    if (autoPromptedTagRef.current === updateInfo.latestTag) return;
    if (isUpdateSnoozed(updateInfo.latestTag)) return;

    autoPromptedTagRef.current = updateInfo.latestTag;
    const timer = window.setTimeout(() => {
      setUpdateModalOpen(true);
    }, 650);
    return () => window.clearTimeout(timer);
  }, [showSplash, updateInfo]);

  const handleSnoozeUpdate = useCallback(() => {
    if (updateInfo?.latestTag) {
      snoozeUpdateTag(updateInfo.latestTag);
    }
    setUpdateModalOpen(false);
  }, [updateInfo]);

  useEffect(() => {
    applyThemeToDocument(theme);
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [activeTab]);

  const triggerSnowShatter = useCallback(() => {
    const now = Date.now();
    if (now - lastShakeAtRef.current < 850) return;
    lastShakeAtRef.current = now;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate([18, 28, 12]);
      }
    } catch {
      // ignore unsupported vibration APIs
    }
    setSnowShatterKey((k) => k + 1);
    setSnowShattering(true);
    if (shatterTimerRef.current) window.clearTimeout(shatterTimerRef.current);
    shatterTimerRef.current = window.setTimeout(() => {
      setSnowShattering(false);
      shatterTimerRef.current = null;
    }, 1550);
  }, []);

  useEffect(() => {
    let lastX: number | null = null;
    let lastY: number | null = null;
    let lastZ: number | null = null;

    const handleDeviceMotion = (event: DeviceMotionEvent) => {
      const acc = event.accelerationIncludingGravity || event.acceleration;
      if (!acc || acc.x === null || acc.y === null || acc.z === null) return;
      if (lastX === null || lastY === null || lastZ === null) {
        lastX = acc.x;
        lastY = acc.y;
        lastZ = acc.z;
        return;
      }
      const delta =
        Math.abs(acc.x - lastX) + Math.abs(acc.y - lastY) + Math.abs(acc.z - lastZ);
      lastX = acc.x;
      lastY = acc.y;
      lastZ = acc.z;
      if (delta > 21) {
        triggerSnowShatter();
      }
    };

    const handleKeyShortcut = (e: KeyboardEvent) => {
      if (e.shiftKey && (e.key === 'S' || e.key === 's')) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        triggerSnowShatter();
      }
    };

    window.addEventListener('devicemotion', handleDeviceMotion);
    window.addEventListener('keydown', handleKeyShortcut);
    return () => {
      window.removeEventListener('devicemotion', handleDeviceMotion);
      window.removeEventListener('keydown', handleKeyShortcut);
      if (shatterTimerRef.current) window.clearTimeout(shatterTimerRef.current);
    };
  }, [triggerSnowShatter]);

  const handleChangeTheme = useCallback((next: ThemeConfig, replay?: boolean) => {
    setTheme(next);
    if (replay) {
      setAnimReplayKey((k) => k + 1);
    }
  }, []);

  const handleResetTheme = useCallback(() => {
    setTheme(DEFAULT_THEME);
    setAnimReplayKey((k) => k + 1);
  }, []);

  const handleReplayAnimations = useCallback(() => {
    setAnimReplayKey((k) => k + 1);
  }, []);

  const handleReplaySplash = useCallback(() => {
    setSplashKey((k) => k + 1);
    setShowSplash(true);
  }, []);

  useEffect(() => {
    let unsubFirestore: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(auth, async (currentUser) => {
      if (unsubFirestore) {
        unsubFirestore();
        unsubFirestore = null;
      }

      setUser(currentUser);

      if (!currentUser) {
        const saved = loadLocalLedger();
        setProfile(saved.profile);
        setAccounts(saved.accounts);
        setBudgets(saved.budgets);
        setTransactions(saved.transactions);
        return;
      }

      try {
        const ensured = await ensureUserProfile({
          uid: currentUser.uid,
          displayName: currentUser.displayName,
          email: currentUser.email,
        });
        setProfile(ensured);

        unsubFirestore = subscribeUserCollections(currentUser.uid, {
          onProfile: (p) => setProfile(p),
          onAccounts: (accs) => setAccounts(accs),
          onTransactions: (txs) => setTransactions(txs),
          onBudgets: (buds) => setBudgets(buds),
          onError: (err) => setStatusNotice(err.message),
        });
      } catch (err) {
        setStatusNotice(err instanceof Error ? err.message : 'Unable to connect to Firestore.');
      }
    });

    return () => {
      unsubAuth();
      if (unsubFirestore) unsubFirestore();
    };
  }, []);

  useEffect(() => {
    if (user) return;
    try {
      window.localStorage.setItem(
        LOCAL_LEDGER_KEY,
        JSON.stringify({ profile, accounts, budgets, transactions })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [user, profile, accounts, budgets, transactions]);

  const prevMonthKey = useMemo(() => shiftMonthKey(selectedMonthKey, -1), [selectedMonthKey]);
  const selectedMonthLabel = useMemo(() => formatMonthLabel(selectedMonthKey), [selectedMonthKey]);
  const prevMonthShort = useMemo(() => formatMonthShort(prevMonthKey), [prevMonthKey]);

  const decTransactions = useMemo(
    () => transactions.filter((t) => t.monthKey === selectedMonthKey),
    [transactions, selectedMonthKey]
  );

  const novExpenses = useMemo(
    () =>
      transactions
        .filter((t) => t.type === 'expense' && t.monthKey === prevMonthKey)
        .reduce((sum, t) => sum + t.amount, 0),
    [transactions, prevMonthKey]
  );

  const monthlyIncome = useMemo(
    () =>
      decTransactions
        .filter((t) => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0),
    [decTransactions]
  );

  const monthlyExpenses = useMemo(
    () =>
      decTransactions
        .filter((t) => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0),
    [decTransactions]
  );

  const monthlySaved = monthlyIncome - monthlyExpenses;
  const savingsRate =
    monthlyIncome > 0 ? Math.max(0, (monthlySaved / monthlyIncome) * 100) : 0;
  const daysElapsedForMonth = useMemo(() => {
    if (selectedMonthKey === currentMonthKey) {
      return Math.max(1, new Date().getDate());
    }
    const [y, m] = selectedMonthKey.split('-').map(Number);
    return Math.max(1, new Date(y || 2026, m || 12, 0).getDate());
  }, [selectedMonthKey, currentMonthKey]);
  const dailyAvgSpend =
    monthlyExpenses > 0 ? Math.round(monthlyExpenses / daysElapsedForMonth) : 0;

  const totalBalance = useMemo(() => {
    const positiveSum = accounts
      .filter((a) => a.kind === 'bank' || a.kind === 'wallet')
      .reduce((sum, a) => sum + a.balance, 0);
    return positiveSum;
  }, [accounts]);

  const sortedRecentTransactions = useMemo(
    () => [...transactions].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt)),
    [transactions]
  );

  const handleAddTransaction = async (tx: TransactionItem) => {
    if (tx.monthKey !== selectedMonthKey) {
      setSelectedMonthKey(tx.monthKey);
      setActivityPeriodMode('this_month');
    }
    const targetAcc = accounts.find((a) => a.id === tx.accountId);
    if (user) {
      await createTransactionInFirestore(user.uid, tx, targetAcc);
      return;
    }
    setTransactions((prev) => [tx, ...prev]);
    if (targetAcc) {
      const delta = tx.type === 'income' ? tx.amount : -tx.amount;
      setAccounts((prev) =>
        prev.map((a) =>
          a.id === targetAcc.id
            ? { ...a, balance: Number((a.balance + delta).toFixed(2)) }
            : a
        )
      );
    }
  };

  const handleDeleteTransaction = async (tx: TransactionItem) => {
    const targetAcc = accounts.find((a) => a.id === tx.accountId);
    if (user) {
      await deleteTransactionInFirestore(user.uid, tx, targetAcc);
      return;
    }
    setTransactions((prev) => prev.filter((t) => t.id !== tx.id));
    if (targetAcc) {
      const reverseDelta = tx.type === 'income' ? -tx.amount : tx.amount;
      setAccounts((prev) =>
        prev.map((a) =>
          a.id === targetAcc.id
            ? { ...a, balance: Number((a.balance + reverseDelta).toFixed(2)) }
            : a
        )
      );
    }
  };

  const handleAddAccount = async (account: AccountItem) => {
    if (user) {
      await createAccountInFirestore(user.uid, account);
      return;
    }
    setAccounts((prev) => [...prev, account]);
  };

  const handleUpdateAccountBalance = async (accountId: string, newBalance: number) => {
    if (user) {
      await updateAccountBalanceInFirestore(user.uid, accountId, newBalance);
      return;
    }
    setAccounts((prev) =>
      prev.map((a) => (a.id === accountId ? { ...a, balance: newBalance } : a))
    );
  };

  const handleDeleteAccount = async (accountId: string) => {
    if (user) {
      await deleteAccountInFirestore(user.uid, accountId);
      return;
    }
    setAccounts((prev) => prev.filter((a) => a.id !== accountId));
  };

  const handleUpdateMonthlyBudget = async (newLimit: number) => {
    if (user) {
      await updateUserProfileSettings(user.uid, { monthlyBudget: newLimit });
      return;
    }
    setProfile((prev) => ({ ...prev, monthlyBudget: newLimit }));
  };

  const handleUpdateCategoryBudget = async (budget: BudgetItem, newLimit: number) => {
    if (user) {
      await updateBudgetLimitInFirestore(user.uid, budget, newLimit);
      return;
    }
    setBudgets((prev) => {
      const exists = prev.some((b) => b.id === budget.id);
      if (exists) {
        return prev.map((b) => (b.id === budget.id ? { ...b, limit: newLimit } : b));
      }
      return [...prev, { ...budget, limit: newLimit }].sort((a, b) => a.order - b.order);
    });
  };

  const handleDeleteCategoryBudget = async (budgetId: string) => {
    if (user) {
      await deleteBudgetFromFirestore(user.uid, budgetId);
      return;
    }
    setBudgets((prev) => prev.filter((b) => b.id !== budgetId));
  };

  return (
    <div
      className={`h-full w-full overflow-hidden max-w-md mx-auto bg-surface glass-backdrop flex flex-col relative md:border-x md:border-outline-subtle/60 ${
        snowShattering ? 'snow-shattering' : ''
      }`}
    >
      <WinterOverlay
        enabled={theme.design.showSnowfall}
        snowSpeed={theme.motion.snowSpeed}
        shatterKey={snowShatterKey}
      />

      <div className="flex-1 min-h-0 relative flex flex-col">
        <div
          ref={scrollContainerRef}
          className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-y-contain pb-6"
        >
          {statusNotice && (
            <div
              role="alert"
              className="mx-page-margin mt-gutter-md px-gutter-lg py-gutter-sm rounded-xl bg-surface-elevated border border-outline text-body-sm text-on-surface flex items-center justify-between gap-gutter-sm z-30"
            >
              <span className="truncate">{statusNotice}</span>
              <button
                type="button"
                onClick={() => setStatusNotice(null)}
                className="text-neon-lime font-label text-label-sm shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          <div key={`${activeTab}-${animReplayKey}`} className="flex flex-col flex-1">
            {activeTab === 'summary' && (
              <SummaryScreen
                monthLabel={selectedMonthLabel}
                prevMonthShort={prevMonthShort}
                totalBalance={totalBalance}
                income={monthlyIncome}
                expenses={monthlyExpenses}
                saved={monthlySaved}
                savingsRate={savingsRate}
                dailyAvgSpend={dailyAvgSpend}
                monthlyBudget={profile.monthlyBudget}
                novExpenses={novExpenses}
                recentTransactions={sortedRecentTransactions}
                allDecTransactions={decTransactions}
                onNavigate={setActiveTab}
                onOpenMonthPicker={() => setMonthPickerOpen(true)}
                themeColors={theme.colors}
                onOpenCustomizer={() => setCustomizerOpen(true)}
                onReplaySplash={handleReplaySplash}
              />
            )}

            {activeTab === 'activity' && (
              <ActivityScreen
                transactions={transactions}
                monthlyExpenses={monthlyExpenses}
                selectedMonthKey={selectedMonthKey}
                currentMonthKey={currentMonthKey}
                periodMode={activityPeriodMode}
                onOpenMonthPicker={() => setMonthPickerOpen(true)}
                onNavigate={setActiveTab}
                onOpenQuickAdd={() => setQuickAddOpen(true)}
                onDeleteTransaction={handleDeleteTransaction}
                showSnowbanks={theme.design.showSnowbanks}
                onOpenCustomizer={() => setCustomizerOpen(true)}
              />
            )}

            {activeTab === 'budget' && (
              <BudgetScreen
                monthLabel={selectedMonthLabel}
                selectedMonthKey={selectedMonthKey}
                ownerId={user?.uid || 'local_preview'}
                monthlyBudget={profile.monthlyBudget}
                budgets={budgets}
                transactions={transactions}
                onOpenMonthPicker={() => setMonthPickerOpen(true)}
                onUpdateMonthlyBudget={handleUpdateMonthlyBudget}
                onUpdateCategoryBudget={handleUpdateCategoryBudget}
                onDeleteCategoryBudget={handleDeleteCategoryBudget}
                onOpenCustomizer={() => setCustomizerOpen(true)}
              />
            )}

            {activeTab === 'analytics' && (
              <AnalyticsScreen
                monthLabel={selectedMonthLabel}
                selectedMonthKey={selectedMonthKey}
                totalBalance={totalBalance}
                income={monthlyIncome}
                expenses={monthlyExpenses}
                transactions={transactions}
                onOpenMonthPicker={() => setMonthPickerOpen(true)}
                onNavigate={setActiveTab}
                onOpenCustomizer={() => setCustomizerOpen(true)}
              />
            )}

            {activeTab === 'accounts' && (
              <AccountsScreen
                ownerId={user?.uid || 'local_preview'}
                accounts={accounts}
                totalBalance={totalBalance}
                onAddAccount={handleAddAccount}
                onUpdateAccountBalance={handleUpdateAccountBalance}
                onDeleteAccount={handleDeleteAccount}
                onOpenCustomizer={() => setCustomizerOpen(true)}
                updateInfo={updateInfo}
                onOpenUpdates={() => {
                  setUpdateModalOpen(true);
                  void handleCheckUpdate();
                }}
              />
            )}
          </div>
        </div>

        {activeTab === 'activity' && (
          <button
            type="button"
            onClick={() => setQuickAddOpen(true)}
            aria-label="Add Transaction"
            className="absolute bottom-4 right-4 z-30 w-14 h-14 rounded-full bg-neon-lime text-on-neon-lime flex items-center justify-center shadow-2xl hover:scale-105 active:scale-95 transition-transform cursor-pointer stretch-row"
            style={{ animationDelay: '180ms' }}
          >
            <SnowBank variant="fab" visible={theme.design.showSnowbanks} />
            <span className="material-symbols-outlined text-headline-md">add</span>
          </button>
        )}
      </div>

      <footer className="shrink-0 relative z-40 pt-3 pb-[max(14px,env(safe-area-inset-bottom))] bg-gradient-to-t from-surface via-surface/95 to-transparent">
        <BottomNav
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          showSnowbanks={theme.design.showSnowbanks}
          hasAppUpdate={Boolean(updateInfo?.hasUpdate)}
        />
      </footer>

      <QuickAddModal
        open={quickAddOpen}
        ownerId={user?.uid || 'local_preview'}
        accounts={accounts}
        onClose={() => setQuickAddOpen(false)}
        onAddTransaction={handleAddTransaction}
      />

      <ThemeCustomizerModal
        open={customizerOpen}
        theme={theme}
        onChangeTheme={handleChangeTheme}
        onResetTheme={handleResetTheme}
        onReplayAnimations={handleReplayAnimations}
        onReplaySplash={handleReplaySplash}
        onClose={() => setCustomizerOpen(false)}
      />

      <MonthPickerModal
        open={monthPickerOpen}
        selectedMonthKey={selectedMonthKey}
        currentMonthKey={currentMonthKey}
        showAllOption={activeTab === 'activity'}
        isAllSelected={activeTab === 'activity' && activityPeriodMode === 'all'}
        transactions={transactions}
        onSelectMonth={(mk) => {
          setSelectedMonthKey(mk);
          setActivityPeriodMode('this_month');
        }}
        onSelectAll={() => setActivityPeriodMode('all')}
        onClose={() => setMonthPickerOpen(false)}
      />

      <AppUpdateModal
        open={updateModalOpen}
        updateInfo={updateInfo}
        checking={updateChecking}
        error={updateError}
        onCheckUpdate={(repo) => void handleCheckUpdate(repo)}
        onSnooze={handleSnoozeUpdate}
        onClose={() => setUpdateModalOpen(false)}
      />

      {showSplash && (
        <SplashScreen
          key={splashKey}
          motionDisabled={theme.motion.entranceStyle === 'none' || theme.motion.speedMultiplier === 0}
          onFinish={() => {
            setShowSplash(false);
            setAnimReplayKey((k) => k + 1);
          }}
        />
      )}
    </div>
  );
}
