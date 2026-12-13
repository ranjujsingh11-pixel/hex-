import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { AppUpdateModal } from './components/AppUpdateModal';
import { BottomNav } from './components/BottomNav';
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
  DEFAULT_AI_SUMMARY,
  DEFAULT_BUDGETS,
  DEFAULT_PROFILE,
  DEFAULT_TRANSACTIONS,
} from './data/defaultData';
import { auth, signInWithGoogle, signOutUser } from './lib/firebase';
import {
  createAccountInFirestore,
  createTransactionInFirestore,
  deleteAccountInFirestore,
  deleteTransactionInFirestore,
  ensureUserProfile,
  seedSampleLedgerForUser,
  subscribeUserCollections,
  updateAccountBalanceInFirestore,
  updateBudgetLimitInFirestore,
  updateUserProfileSettings,
} from './services/financeService';
import { checkForAppUpdate, type AppUpdateInfo } from './services/updateService';
import type {
  AccountItem,
  BudgetItem,
  TabId,
  TransactionItem,
  UserProfileData,
} from './types/finance';
import type { ThemeConfig } from './types/theme';
import {
  applyThemeToDocument,
  DEFAULT_THEME,
  loadSavedTheme,
  saveTheme,
} from './utils/themeUtils';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('summary');
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeConfig>(() => loadSavedTheme());
  const [animReplayKey, setAnimReplayKey] = useState(0);
  const [showSplash, setShowSplash] = useState(true);
  const [splashKey, setSplashKey] = useState(0);
  const [activityPeriodMode, setActivityPeriodMode] = useState<'this_month' | 'all'>('this_month');
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  // Firebase Auth State
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  // Ledger State (defaults to faithful Dec 2026 preview when signed out)
  const [profile, setProfile] = useState<UserProfileData>(DEFAULT_PROFILE);
  const [accounts, setAccounts] = useState<AccountItem[]>(DEFAULT_ACCOUNTS);
  const [budgets, setBudgets] = useState<BudgetItem[]>(DEFAULT_BUDGETS);
  const [transactions, setTransactions] = useState<TransactionItem[]>(DEFAULT_TRANSACTIONS);

  // AI Summary State
  const [aiSummary, setAiSummary] = useState<string>(DEFAULT_AI_SUMMARY);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // App Update State
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(null);
  const [updateChecking, setUpdateChecking] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);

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

  useEffect(() => {
    applyThemeToDocument(theme);
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [activeTab]);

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
      setAuthReady(true);

      if (!currentUser) {
        setProfile(DEFAULT_PROFILE);
        setAccounts(DEFAULT_ACCOUNTS);
        setBudgets(DEFAULT_BUDGETS);
        setTransactions(DEFAULT_TRANSACTIONS);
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

  const decTransactions = useMemo(
    () => transactions.filter((t) => t.monthKey === '2026-12'),
    [transactions]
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
  const dailyAvgSpend = Math.round(monthlyExpenses / 13);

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

  const handleRefreshAiSummary = useCallback(async () => {
    setAiLoading(true);
    setStatusNotice(null);
    try {
      const topCategories = budgets.map((b) => ({
        category: b.category,
        spent: decTransactions
          .filter((t) => t.type === 'expense' && t.category === b.category)
          .reduce((sum, t) => sum + t.amount, 0),
        limit: b.limit,
      }));

      const res = await fetch('/api/ai/insight', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          monthLabel: 'Dec 2026',
          income: monthlyIncome,
          expenses: monthlyExpenses,
          saved: monthlySaved,
          savingsRate,
          budgetLimit: profile.monthlyBudget,
          topCategories,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to generate AI insight.');
      }
      if (data.summary) {
        setAiSummary(data.summary);
      }
    } catch (err) {
      setStatusNotice(
        err instanceof Error ? err.message : 'Unable to generate AI summary right now.'
      );
    } finally {
      setAiLoading(false);
    }
  }, [budgets, decTransactions, monthlyIncome, monthlyExpenses, monthlySaved, savingsRate, profile.monthlyBudget]);

  const handleAddTransaction = async (tx: TransactionItem) => {
    if (tx.monthKey !== '2026-12') {
      setActivityPeriodMode('all');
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
    setBudgets((prev) =>
      prev.map((b) => (b.id === budget.id ? { ...b, limit: newLimit } : b))
    );
  };

  const handleUpdatePrimaryUpi = async (upi: string) => {
    if (user) {
      await updateUserProfileSettings(user.uid, { primaryUpi: upi });
      return;
    }
    setProfile((prev) => ({ ...prev, primaryUpi: upi }));
  };

  const handleSignIn = async () => {
    setStatusNotice(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setStatusNotice(err instanceof Error ? err.message : 'Google Sign-In failed.');
    }
  };

  const handleSignOut = async () => {
    setStatusNotice(null);
    await signOutUser();
  };

  const handleSeedDemo = async () => {
    if (!user) return;
    setStatusNotice(null);
    try {
      await seedSampleLedgerForUser(user.uid);
    } catch (err) {
      setStatusNotice(err instanceof Error ? err.message : 'Unable to seed sample data.');
    }
  };

  return (
    <div className="h-full w-full overflow-hidden max-w-md mx-auto bg-surface glass-backdrop flex flex-col relative md:border-x md:border-outline-subtle/60">
      <WinterOverlay
        enabled={theme.design.showSnowfall}
        snowSpeed={theme.motion.snowSpeed}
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
                monthLabel="Dec 2026"
                totalBalance={totalBalance}
                income={monthlyIncome}
                expenses={monthlyExpenses}
                saved={monthlySaved}
                savingsRate={savingsRate}
                dailyAvgSpend={dailyAvgSpend}
                monthlyBudget={profile.monthlyBudget}
                aiSummary={aiSummary}
                aiLoading={aiLoading}
                onRefreshAiSummary={handleRefreshAiSummary}
                recentTransactions={sortedRecentTransactions}
                allDecTransactions={decTransactions}
                onNavigate={setActiveTab}
                themeColors={theme.colors}
                onOpenCustomizer={() => setCustomizerOpen(true)}
                onReplaySplash={handleReplaySplash}
              />
            )}

            {activeTab === 'activity' && (
              <ActivityScreen
                transactions={transactions}
                monthlyExpenses={monthlyExpenses}
                periodMode={activityPeriodMode}
                onChangePeriodMode={setActivityPeriodMode}
                onNavigate={setActiveTab}
                onOpenQuickAdd={() => setQuickAddOpen(true)}
                onDeleteTransaction={handleDeleteTransaction}
                showSnowbanks={theme.design.showSnowbanks}
                onOpenCustomizer={() => setCustomizerOpen(true)}
              />
            )}

            {activeTab === 'budget' && (
              <BudgetScreen
                monthLabel="Dec 2026"
                monthlyBudget={profile.monthlyBudget}
                budgets={budgets.length > 0 ? budgets : DEFAULT_BUDGETS}
                transactions={transactions}
                onUpdateMonthlyBudget={handleUpdateMonthlyBudget}
                onUpdateCategoryBudget={handleUpdateCategoryBudget}
                onOpenCustomizer={() => setCustomizerOpen(true)}
              />
            )}

            {activeTab === 'analytics' && (
              <AnalyticsScreen
                monthLabel="Dec 2026"
                totalBalance={totalBalance}
                income={monthlyIncome}
                expenses={monthlyExpenses}
                transactions={transactions}
                onNavigate={setActiveTab}
                onOpenCustomizer={() => setCustomizerOpen(true)}
              />
            )}

            {activeTab === 'accounts' && (
              <AccountsScreen
                user={user}
                authReady={authReady}
                primaryUpi={profile.primaryUpi}
                seededDemo={profile.seededDemo}
                accounts={accounts}
                totalBalance={totalBalance}
                onSignIn={handleSignIn}
                onSignOut={handleSignOut}
                onSeedDemoData={handleSeedDemo}
                onAddAccount={handleAddAccount}
                onUpdateAccountBalance={handleUpdateAccountBalance}
                onDeleteAccount={handleDeleteAccount}
                onUpdatePrimaryUpi={handleUpdatePrimaryUpi}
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
            className="absolute bottom-4 right-4 z-30 w-14 h-14 rounded-full bg-neon-lime text-on-neon-lime flex items-center justify-center shadow-2xl hover:scale-105 active:scale-95 transition-transform cursor-pointer"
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

      <AppUpdateModal
        open={updateModalOpen}
        updateInfo={updateInfo}
        checking={updateChecking}
        error={updateError}
        onCheckUpdate={(repo) => void handleCheckUpdate(repo)}
        onClose={() => setUpdateModalOpen(false)}
      />

      {showSplash && (
        <SplashScreen
          key={splashKey}
          motionDisabled={theme.motion.entranceStyle === 'none' || theme.motion.speedMultiplier === 0}
          onFinish={() => setShowSplash(false)}
        />
      )}
    </div>
  );
}
