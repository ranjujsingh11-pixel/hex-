import { useState } from 'react';
import type { User } from 'firebase/auth';
import { getAppVersion, type AppUpdateInfo } from '../../services/updateService';
import type { AccountItem, AccountKind } from '../../types/finance';
import { createSafeId, formatINR } from '../../utils/formatters';

interface AccountsScreenProps {
  user: User | null;
  authReady: boolean;
  primaryUpi: string;
  accounts: AccountItem[];
  totalBalance: number;
  onSignIn: () => void;
  onSignOut: () => void;
  onAddAccount: (account: AccountItem) => void;
  onUpdateAccountBalance: (accountId: string, newBalance: number) => void;
  onDeleteAccount: (accountId: string) => void;
  onUpdatePrimaryUpi: (upi: string) => void;
  onOpenCustomizer: () => void;
  updateInfo: AppUpdateInfo | null;
  onOpenUpdates: () => void;
}

export function AccountsScreen({
  user,
  authReady,
  primaryUpi,
  accounts,
  totalBalance,
  onSignIn,
  onSignOut,
  onAddAccount,
  onUpdateAccountBalance,
  onDeleteAccount,
  onUpdatePrimaryUpi,
  onOpenCustomizer,
  updateInfo,
  onOpenUpdates,
}: AccountsScreenProps) {
  const currentVersion = updateInfo?.currentVersion || getAppVersion();
  const [linkOpen, setLinkOpen] = useState(false);
  const [accName, setAccName] = useState('');
  const [accKind, setAccKind] = useState<AccountKind>('bank');
  const [accLastFour, setAccLastFour] = useState('');
  const [accBalance, setAccBalance] = useState('');

  const [editingAccount, setEditingAccount] = useState<AccountItem | null>(null);
  const [editBalInput, setEditBalInput] = useState('');

  const [editingUpi, setEditingUpi] = useState(false);
  const [upiInput, setUpiInput] = useState(primaryUpi);

  const bankAccounts = accounts.filter((a) => a.kind === 'bank');
  const cardsAndWallets = accounts.filter((a) => a.kind !== 'bank');
  const activeCount = accounts.filter((a) => a.balance >= 0).length;

  const handleLinkSubmit = () => {
    const cleanName = accName.trim();
    const numericBalance = Number(accBalance);
    if (!cleanName || !Number.isFinite(numericBalance)) return;

    const cleanLastFour = accLastFour.replace(/\D/g, '').slice(0, 4);
    const icon =
      accKind === 'bank'
        ? 'account_balance'
        : accKind === 'card'
        ? 'credit_card'
        : 'wallet';

    const subtitle =
      accKind === 'wallet'
        ? 'Manual tracking'
        : cleanLastFour
        ? `•••• ${cleanLastFour}`
        : accKind === 'card'
        ? 'Credit Card'
        : 'Linked Bank';

    onAddAccount({
      id: createSafeId('acc'),
      ownerId: user?.uid || 'local_preview',
      name: cleanName.slice(0, 60),
      kind: accKind,
      lastFour: cleanLastFour,
      subtitle,
      balance: numericBalance,
      isPrimary: false,
      icon,
    });
    setAccName('');
    setAccLastFour('');
    setAccBalance('');
    setLinkOpen(false);
  };

  return (
    <>
      <header className="px-page-margin pt-gutter-xl pb-gutter-md flex items-center justify-between gap-gutter-md">
        <div className="flex flex-col">
          <span className="font-label text-label-sm text-neon-lime uppercase tracking-wider">
            Connected
          </span>
          <h1 className="font-headline text-headline-lg text-on-surface">Accounts</h1>
        </div>
        <div className="flex items-center gap-gutter-sm">
          {authReady && (
            user ? (
              <button
                type="button"
                onClick={onSignOut}
                className="px-gutter-md py-gutter-xs rounded-full bg-surface-card border border-outline-subtle font-label text-label-sm text-on-surface-secondary hover:text-on-surface glass-card cursor-pointer transition-colors"
              >
                Sign out
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="px-gutter-md py-gutter-xs rounded-full bg-neon-lime text-on-neon-lime font-label text-label-sm cursor-pointer hover:opacity-90 transition-opacity"
              >
                Sign in with Google
              </button>
            )
          )}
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
        {/* Combined Net Liquidity Card */}
        <section aria-label="Combined Accounts Balance">
          <article className="balance-card-gradient border border-outline-subtle rounded-xl p-gutter-xl flex flex-col gap-gutter-md stretch-row">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-on-surface-secondary uppercase tracking-wider">
                Total Linked Balance
              </span>
              <span className="px-gutter-md py-gutter-xs rounded-full bg-neon-lime-container text-on-neon-lime-container font-label text-label-sm tabular-nums">
                {activeCount} Active
              </span>
            </div>
            <p className="font-display text-display-lg-mobile text-on-surface tabular-nums">
              {formatINR(totalBalance, true)}
            </p>
            <button
              type="button"
              onClick={() => {
                setUpiInput(primaryUpi);
                setEditingUpi(true);
              }}
              className="text-left font-mono text-mono-sm text-on-surface-secondary hover:text-neon-lime transition-colors cursor-pointer"
            >
              Primary UPI: {primaryUpi}
            </button>
          </article>
        </section>

        {/* Bank Accounts */}
        <section aria-label="Bank Accounts" className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-title-md text-on-surface">Bank Accounts</h2>
            <button
              type="button"
              onClick={() => {
                setAccKind('bank');
                setLinkOpen(true);
              }}
              className="font-label text-label-sm text-neon-lime hover:underline cursor-pointer"
            >
              + Link Bank
            </button>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            {bankAccounts.map((acc, idx) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => {
                  setEditingAccount(acc);
                  setEditBalInput(String(acc.balance));
                }}
                className="w-full text-left cursor-pointer"
              >
                <article
                  className="bg-surface-card border border-outline-subtle rounded-xl p-gutter-lg flex items-center justify-between gap-gutter-md glass-card hover:bg-surface-elevated transition-colors stretch-row"
                  style={{ animationDelay: `${70 + idx * 55}ms` }}
                >
                  <div className="flex items-center gap-gutter-md">
                    <span
                      className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                        acc.isPrimary
                          ? 'bg-neon-lime-container text-on-neon-lime-container'
                          : 'bg-soft-lavender-container text-on-soft-lavender-container'
                      }`}
                    >
                      <span className="material-symbols-outlined text-title-md">{acc.icon}</span>
                    </span>
                    <div className="flex flex-col">
                      <h3 className="font-title text-title-md text-on-surface">{acc.name}</h3>
                      <span className="font-mono text-mono-sm text-on-surface-secondary">
                        {acc.subtitle}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`font-title text-title-md tabular-nums ${
                      acc.isPrimary ? 'text-neon-lime' : 'text-on-surface'
                    }`}
                  >
                    {formatINR(acc.balance, acc.balance % 1 !== 0)}
                  </span>
                </article>
              </button>
            ))}
            {bankAccounts.length === 0 && (
              <div className="bg-surface-card border border-outline-subtle rounded-xl p-gutter-lg text-center flex flex-col items-center gap-gutter-sm glass-card">
                <p className="font-body text-body-sm text-on-surface-secondary">
                  No bank accounts added yet.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setAccKind('bank');
                    setLinkOpen(true);
                  }}
                  className="px-gutter-lg py-gutter-xs rounded-full bg-neon-lime text-on-neon-lime font-label text-label-sm cursor-pointer"
                >
                  + Link Bank Account
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Cards & Wallets */}
        <section aria-label="Cards and Wallets" className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-title-md text-on-surface">Cards &amp; Wallets</h2>
            <button
              type="button"
              onClick={() => {
                setAccKind('card');
                setLinkOpen(true);
              }}
              className="font-label text-label-sm text-on-surface-secondary hover:text-neon-lime cursor-pointer"
            >
              + Add Card
            </button>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            {cardsAndWallets.map((acc, idx) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => {
                  setEditingAccount(acc);
                  setEditBalInput(String(acc.balance));
                }}
                className="w-full text-left cursor-pointer"
              >
                <article
                  className="bg-surface-card border border-outline-subtle rounded-xl p-gutter-lg flex items-center justify-between gap-gutter-md glass-card hover:bg-surface-elevated transition-colors stretch-row"
                  style={{ animationDelay: `${180 + idx * 55}ms` }}
                >
                  <div className="flex items-center gap-gutter-md">
                    <span className="w-11 h-11 rounded-full bg-surface-elevated text-on-surface flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-title-md">{acc.icon}</span>
                    </span>
                    <div className="flex flex-col">
                      <h3 className="font-title text-title-md text-on-surface">{acc.name}</h3>
                      <span
                        className={
                          acc.kind === 'wallet'
                            ? 'font-body text-body-sm text-on-surface-secondary'
                            : 'font-mono text-mono-sm text-on-surface-secondary'
                        }
                      >
                        {acc.subtitle}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`font-title text-title-md tabular-nums ${
                      acc.balance < 0 ? 'text-coral' : 'text-on-surface'
                    }`}
                  >
                    {formatINR(acc.balance, acc.balance % 1 !== 0)}
                  </span>
                </article>
              </button>
            ))}
            {cardsAndWallets.length === 0 && (
              <div className="bg-surface-card border border-outline-subtle rounded-xl p-gutter-lg text-center flex flex-col items-center gap-gutter-sm glass-card">
                <p className="font-body text-body-sm text-on-surface-secondary">
                  No cards or cash wallets added yet.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setAccKind('wallet');
                    setLinkOpen(true);
                  }}
                  className="px-gutter-lg py-gutter-xs rounded-full bg-surface-elevated text-on-surface font-label text-label-sm cursor-pointer hover:text-neon-lime"
                >
                  + Add Card or Wallet
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Appearance & Motion Quick Entry */}
        <section aria-label="Appearance and Motion">
          <button
            type="button"
            onClick={onOpenCustomizer}
            className="w-full text-left cursor-pointer"
          >
            <article
              className="bg-surface-card border border-outline-subtle rounded-xl p-gutter-lg flex items-center justify-between gap-gutter-md glass-card hover:bg-surface-elevated transition-colors stretch-row"
              style={{ animationDelay: '240ms' }}
            >
              <div className="flex items-center gap-gutter-md">
                <span className="w-11 h-11 rounded-full bg-neon-lime-container text-on-neon-lime-container flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-title-md">palette</span>
                </span>
                <div className="flex flex-col">
                  <h3 className="font-title text-title-md text-on-surface">
                    Theme, Colors &amp; Animation
                  </h3>
                  <span className="font-body text-body-sm text-on-surface-secondary">
                    Customize palette, glass blur, radius &amp; motion
                  </span>
                </div>
              </div>
              <span className="material-symbols-outlined text-title-md text-on-surface-secondary">
                chevron_right
              </span>
            </article>
          </button>
        </section>

        {/* App Updates & Version Check */}
        <section aria-label="App Updates">
          <button
            type="button"
            onClick={onOpenUpdates}
            className="w-full text-left cursor-pointer"
          >
            <article
              className="bg-surface-card border border-outline-subtle rounded-xl p-gutter-lg flex items-center justify-between gap-gutter-md glass-card hover:bg-surface-elevated transition-colors stretch-row"
              style={{ animationDelay: '295ms' }}
            >
              <div className="flex items-center gap-gutter-md min-w-0">
                <span
                  className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                    updateInfo?.hasUpdate
                      ? 'bg-neon-lime text-on-neon-lime'
                      : 'bg-soft-lavender-container text-on-soft-lavender-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-md">system_update</span>
                </span>
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-gutter-xs">
                    <h3 className="font-title text-title-md text-on-surface">App Updates</h3>
                    <span className="font-mono text-mono-sm text-on-surface-secondary">
                      v{currentVersion}
                    </span>
                  </div>
                  <span
                    className={`font-body text-body-sm truncate ${
                      updateInfo?.hasUpdate ? 'text-neon-lime' : 'text-on-surface-secondary'
                    }`}
                  >
                    {updateInfo?.hasUpdate
                      ? `Update ${updateInfo.latestTag} available · Tap to install`
                      : updateInfo?.found
                      ? 'Up to date · Tap to check or download APK'
                      : 'Check for latest releases & APK updates'}
                  </span>
                </div>
              </div>
              {updateInfo?.hasUpdate ? (
                <span className="px-gutter-sm py-0.5 rounded-full bg-neon-lime-container text-on-neon-lime-container font-label text-label-sm shrink-0">
                  Update
                </span>
              ) : (
                <span className="material-symbols-outlined text-title-md text-on-surface-secondary shrink-0">
                  chevron_right
                </span>
              )}
            </article>
          </button>
        </section>
      </main>

      {/* Link Account Modal */}
      {linkOpen && (
        <div
          className="fixed inset-0 z-50 bg-surface/80 backdrop-blur-md flex items-end justify-center p-gutter-lg"
          onClick={() => setLinkOpen(false)}
        >
          <div
            className="w-full max-w-md bg-surface-card border border-outline rounded-xl p-gutter-xl flex flex-col gap-gutter-md glass-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">Link Account</h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setLinkOpen(false)}
                className="w-8 h-8 rounded-full bg-surface-elevated text-on-surface-secondary flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-gutter-sm">
              {(['bank', 'card', 'wallet'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setAccKind(k)}
                  className={`py-gutter-sm rounded-full font-label text-label-sm capitalize cursor-pointer ${
                    accKind === k
                      ? 'bg-neon-lime text-on-neon-lime'
                      : 'bg-surface-secondary text-on-surface-secondary'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>

            <input
              type="text"
              maxLength={60}
              value={accName}
              onChange={(e) => setAccName(e.target.value)}
              placeholder="Account Name (e.g. ICICI Coral)"
              className="w-full bg-surface-secondary border border-outline-subtle rounded-md px-gutter-lg py-gutter-md font-body text-body-md text-on-surface placeholder:text-on-surface-secondary"
            />
            {accKind !== 'wallet' && (
              <input
                type="text"
                maxLength={4}
                value={accLastFour}
                onChange={(e) => setAccLastFour(e.target.value)}
                placeholder="Last 4 digits (optional)"
                className="w-full bg-surface-secondary border border-outline-subtle rounded-md px-gutter-lg py-gutter-md font-body text-body-md text-on-surface placeholder:text-on-surface-secondary"
              />
            )}
            <input
              type="number"
              value={accBalance}
              onChange={(e) => setAccBalance(e.target.value)}
              placeholder="Current Balance in ₹"
              className="w-full bg-surface-secondary border border-outline-subtle rounded-md px-gutter-lg py-gutter-md font-body text-body-md text-on-surface placeholder:text-on-surface-secondary"
            />
            <button
              type="button"
              onClick={handleLinkSubmit}
              className="w-full py-gutter-md rounded-full bg-neon-lime text-on-neon-lime font-label text-label-lg cursor-pointer"
            >
              Link Account
            </button>
          </div>
        </div>
      )}

      {/* Edit Account Balance Modal */}
      {editingAccount && (
        <div
          className="fixed inset-0 z-50 bg-surface/80 backdrop-blur-md flex items-end justify-center p-gutter-lg"
          onClick={() => setEditingAccount(null)}
        >
          <div
            className="w-full max-w-md bg-surface-card border border-outline rounded-xl p-gutter-xl flex flex-col gap-gutter-md glass-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">
                {editingAccount.name}
              </h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setEditingAccount(null)}
                className="w-8 h-8 rounded-full bg-surface-elevated text-on-surface-secondary flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </div>
            <input
              type="number"
              value={editBalInput}
              onChange={(e) => setEditBalInput(e.target.value)}
              placeholder="Balance in ₹"
              className="w-full bg-surface-secondary border border-outline-subtle rounded-md px-gutter-lg py-gutter-md font-body text-body-md text-on-surface placeholder:text-on-surface-secondary"
            />
            <div className="grid grid-cols-2 gap-gutter-sm">
              <button
                type="button"
                onClick={() => {
                  onDeleteAccount(editingAccount.id);
                  setEditingAccount(null);
                }}
                className="w-full py-gutter-md rounded-full bg-surface-elevated text-on-surface font-label text-label-lg cursor-pointer"
              >
                Remove
              </button>
              <button
                type="button"
                onClick={() => {
                  const val = Number(editBalInput);
                  if (Number.isFinite(val)) {
                    onUpdateAccountBalance(editingAccount.id, val);
                    setEditingAccount(null);
                  }
                }}
                className="w-full py-gutter-md rounded-full bg-neon-lime text-on-neon-lime font-label text-label-lg cursor-pointer"
              >
                Update Balance
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Primary UPI Modal */}
      {editingUpi && (
        <div
          className="fixed inset-0 z-50 bg-surface/80 backdrop-blur-md flex items-end justify-center p-gutter-lg"
          onClick={() => setEditingUpi(false)}
        >
          <div
            className="w-full max-w-md bg-surface-card border border-outline rounded-xl p-gutter-xl flex flex-col gap-gutter-md glass-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">Primary UPI ID</h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setEditingUpi(false)}
                className="w-8 h-8 rounded-full bg-surface-elevated text-on-surface-secondary flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </div>
            <input
              type="text"
              maxLength={80}
              value={upiInput}
              onChange={(e) => setUpiInput(e.target.value)}
              placeholder="name@okaxis"
              className="w-full bg-surface-secondary border border-outline-subtle rounded-md px-gutter-lg py-gutter-md font-body text-body-md text-on-surface placeholder:text-on-surface-secondary"
            />
            <button
              type="button"
              onClick={() => {
                if (upiInput.trim()) {
                  onUpdatePrimaryUpi(upiInput.trim());
                  setEditingUpi(false);
                }
              }}
              className="w-full py-gutter-md rounded-full bg-neon-lime text-on-neon-lime font-label text-label-lg cursor-pointer"
            >
              Save UPI ID
            </button>
          </div>
        </div>
      )}
    </>
  );
}
