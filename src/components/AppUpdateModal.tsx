import { useEffect, useRef, useState, type TouchEvent } from 'react';
import {
  formatApkSize,
  getAppVersion,
  getSavedUpdateRepo,
  isNativeApkUpdaterAvailable,
  refreshWebApp,
  saveUpdateRepo,
  startInPlaceApkUpdate,
  type AppUpdateInfo,
} from '../services/updateService';

interface AppUpdateModalProps {
  open: boolean;
  updateInfo: AppUpdateInfo | null;
  checking: boolean;
  error: string | null;
  onCheckUpdate: (repo?: string) => void;
  onSnooze: () => void;
  onClose: () => void;
}

function formatPublishedDate(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function AppUpdateModal({
  open,
  updateInfo,
  checking,
  error,
  onCheckUpdate,
  onSnooze,
  onClose,
}: AppUpdateModalProps) {
  const [repoInput, setRepoInput] = useState(() => getSavedUpdateRepo());
  const [showRepoEditor, setShowRepoEditor] = useState(false);
  const [downloadStarted, setDownloadStarted] = useState(false);
  const [updatingNative, setUpdatingNative] = useState(false);
  const [downloadPercent, setDownloadPercent] = useState<number | null>(null);
  const [nativeStatusMsg, setNativeStatusMsg] = useState<string | null>(null);
  const [nativeError, setNativeError] = useState<string | null>(null);
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const dragStartYRef = useRef<number | null>(null);
  const hasNativeUpdater = isNativeApkUpdaterAvailable();

  useEffect(() => {
    if (!open) {
      setDownloadStarted(false);
      setUpdatingNative(false);
      setDownloadPercent(null);
      setNativeStatusMsg(null);
      setNativeError(null);
    }
  }, [open, updateInfo?.latestTag]);

  if (!open) return null;

  const currentVersion = updateInfo?.currentVersion || getAppVersion();
  const hasUpdate = Boolean(updateInfo?.hasUpdate);
  const latestTag = updateInfo?.latestTag || null;
  const apkUrl = updateInfo?.apkUrl || null;
  const apkName = updateInfo?.apkName || 'Expense-Tracker.apk';
  const apkSizeLabel = formatApkSize(updateInfo?.apkSizeBytes);
  const releasePageUrl =
    updateInfo?.releasePageUrl || `https://github.com/${getSavedUpdateRepo()}/releases`;
  const publishedLabel = formatPublishedDate(updateInfo?.publishedAt || null);

  const handleTouchStartDrag = (e: TouchEvent<HTMLDivElement>) => {
    dragStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchMoveDrag = (e: TouchEvent<HTMLDivElement>) => {
    if (dragStartYRef.current === null) return;
    const delta = (e.touches[0]?.clientY ?? 0) - dragStartYRef.current;
    if (delta > 0) setDragOffsetY(delta);
  };

  const handleTouchEndDrag = () => {
    if (dragOffsetY > 90) {
      onClose();
    }
    setDragOffsetY(0);
    dragStartYRef.current = null;
  };

  const handleStartDownload = () => {
    setDownloadStarted(true);
    setNativeError(null);
  };

  const handleNativeUpdate = async () => {
    if (!apkUrl || updatingNative) return;
    setUpdatingNative(true);
    setDownloadPercent(0);
    setNativeError(null);
    setNativeStatusMsg('Downloading update inside Expense Tracker…');
    try {
      const status = await startInPlaceApkUpdate(apkUrl, (pct) => {
        setDownloadPercent(pct);
      });
      if (status === 'needs_permission') {
        setDownloadPercent(null);
        setNativeStatusMsg(
          'Allow "Install unknown apps" for Expense Tracker in Settings, then tap Update Now again.'
        );
      } else {
        setDownloadPercent(100);
        setNativeStatusMsg(
          'Opening Android installer — tap Update to upgrade directly without uninstalling.'
        );
      }
    } catch (err) {
      setNativeStatusMsg(null);
      setDownloadPercent(null);
      setNativeError(
        err instanceof Error ? err.message : 'Unable to start in-app update.'
      );
    } finally {
      setUpdatingNative(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end justify-center sheet-backdrop-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="App Update Notification"
    >
      <div
        className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-surface-card border-t border-x border-outline rounded-t-[30px] px-5 pt-2.5 pb-[max(22px,env(safe-area-inset-bottom))] flex flex-col gap-4 shadow-2xl sheet-slide-up"
        style={
          dragOffsetY > 0
            ? { transform: `translateY(${dragOffsetY}px)`, transition: 'none' }
            : undefined
        }
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag Handle */}
        <div
          className="pt-0.5 pb-1 flex flex-col gap-3"
          onTouchStart={handleTouchStartDrag}
          onTouchMove={handleTouchMoveDrag}
          onTouchEnd={handleTouchEndDrag}
        >
          <div className="w-10 h-1 rounded-full bg-on-surface-secondary/40 mx-auto" />

          {/* Header */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-full bg-neon-lime-container border border-neon-lime/35 flex items-center justify-center shrink-0 text-neon-lime">
                <span className="material-symbols-outlined text-[24px]">
                  {hasUpdate ? 'install_mobile' : 'system_update'}
                </span>
              </div>
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-1.5 font-label text-[11px] tracking-wide truncate">
                  <span className={hasUpdate ? 'text-neon-lime' : 'text-on-surface-secondary'}>
                    {hasUpdate
                      ? 'Update available'
                      : checking
                      ? 'Checking updates'
                      : updateInfo?.found
                      ? 'Up to date'
                      : 'App updates'}
                  </span>
                  {publishedLabel && (
                    <>
                      <span className="text-on-surface-secondary" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-on-surface-secondary">{publishedLabel}</span>
                    </>
                  )}
                </div>
                <h2 className="font-headline text-[21px] leading-tight font-bold text-on-surface truncate">
                  {hasUpdate && latestTag ? `Expense Tracker ${latestTag}` : `Expense Tracker v${currentVersion}`}
                </h2>
              </div>
            </div>

            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="w-10 h-10 rounded-full bg-surface-elevated border border-outline/70 text-on-surface flex items-center justify-center shrink-0 cursor-pointer hover:opacity-90 active:scale-95 transition-all"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
        </div>

        {/* Version Transition Card */}
        <div className="rounded-2xl bg-surface-secondary border border-outline-subtle p-4 flex flex-col gap-2.5">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[15px] text-on-surface-secondary tabular-nums">
              v{currentVersion}
            </span>
            <span className="material-symbols-outlined text-[18px] text-on-surface-secondary">
              arrow_forward
            </span>
            <span
              className={`font-mono text-[15px] font-semibold tabular-nums ${
                hasUpdate ? 'text-neon-lime' : 'text-on-surface'
              }`}
            >
              {checking
                ? 'Checking…'
                : latestTag
                ? latestTag
                : updateInfo?.found === false
                ? 'No release'
                : `v${currentVersion}`}
            </span>
          </div>

          <div className="flex items-center gap-2 text-[13px] font-mono">
            <span className="text-on-surface-secondary truncate">{apkName}</span>
            {apkSizeLabel && (
              <>
                <span className="text-on-surface-secondary/60" aria-hidden="true">
                  ·
                </span>
                <span className="text-neon-lime tabular-nums shrink-0">{apkSizeLabel}</span>
              </>
            )}
          </div>

          <p className="font-body text-[12px] text-on-surface-secondary/90 pt-1 border-t border-outline-subtle/70">
            Updates install directly over your existing Expense Tracker app without uninstalling or clearing your saved entries.
          </p>
        </div>

        {(error || nativeError) && (
          <div className="rounded-2xl bg-surface-secondary border border-outline px-4 py-3 font-body text-body-sm text-coral">
            {nativeError || error}
          </div>
        )}

        {/* What's New Card */}
        <div className="rounded-2xl bg-surface-secondary border border-outline-subtle p-4 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="material-symbols-outlined text-[18px] text-neon-lime shrink-0">
                auto_awesome
              </span>
              <span className="font-title text-[14px] font-semibold text-on-surface truncate">
                What&apos;s new in this version
              </span>
            </div>
            <a
              href={releasePageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 font-label text-[12px] text-neon-lime hover:opacity-85 whitespace-nowrap shrink-0"
            >
              <span>Full notes</span>
              <span className="material-symbols-outlined text-[15px]">open_in_new</span>
            </a>
          </div>

          <div className="max-h-32 overflow-y-auto pr-1">
            <p className="font-body text-[13px] leading-relaxed text-on-surface-secondary whitespace-pre-line break-words">
              {updateInfo?.releaseNotes?.trim()
                ? updateInfo.releaseNotes.trim()
                : hasUpdate
                ? `Bug fixes, performance improvements, and the latest Expense Tracker build (${latestTag}).`
                : 'You have the latest installed build. Tap Check Updates below to look for a newer release.'}
            </p>
          </div>
        </div>

        {(downloadStarted || nativeStatusMsg || downloadPercent !== null) && (
          <div className="rounded-2xl bg-neon-lime-container/70 border border-neon-lime/35 px-4 py-3 flex flex-col gap-2">
            <p className="font-body text-[12px] text-on-neon-lime-container">
              {nativeStatusMsg ||
                'Download started. Open the downloaded APK and tap Update to upgrade in place without deleting your app.'}
            </p>
            {downloadPercent !== null && (
              <div className="w-full h-1.5 rounded-full bg-surface/60 overflow-hidden">
                <div
                  className="h-full rounded-full bg-neon-lime transition-all duration-150"
                  style={{ width: `${downloadPercent}%` }}
                />
              </div>
            )}
          </div>
        )}

        {/* Bottom Primary Pill Buttons */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            disabled={updatingNative}
            onClick={hasUpdate ? onSnooze : () => void refreshWebApp()}
            className="h-12 rounded-full bg-surface-elevated border border-outline/80 text-on-surface font-label text-[14px] flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50"
          >
            {hasUpdate ? (
              <span>Later</span>
            ) : (
              <>
                <span className="material-symbols-outlined text-[18px]">refresh</span>
                <span>Refresh Web</span>
              </>
            )}
          </button>

          {hasUpdate && apkUrl && hasNativeUpdater ? (
            <button
              type="button"
              disabled={updatingNative}
              onClick={() => void handleNativeUpdate()}
              className="h-12 rounded-full bg-neon-lime text-on-neon-lime font-label text-[14px] font-semibold flex items-center justify-center gap-1.5 lime-glow cursor-pointer hover:opacity-95 active:scale-[0.98] transition-all disabled:opacity-70"
            >
              <span className="material-symbols-outlined text-[18px]">download</span>
              <span>
                {updatingNative
                  ? downloadPercent !== null
                    ? `${downloadPercent}%`
                    : 'Updating…'
                  : 'Update Now'}
              </span>
            </button>
          ) : hasUpdate && apkUrl ? (
            <a
              href={apkUrl}
              target="_blank"
              rel="noopener noreferrer"
              download={apkName}
              onClick={handleStartDownload}
              className="h-12 rounded-full bg-neon-lime text-on-neon-lime font-label text-[14px] font-semibold flex items-center justify-center gap-1.5 lime-glow hover:opacity-95 active:scale-[0.98] transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">download</span>
              <span>Update Now</span>
            </a>
          ) : apkUrl && updateInfo?.found && hasNativeUpdater ? (
            <button
              type="button"
              disabled={updatingNative}
              onClick={() => void handleNativeUpdate()}
              className="h-12 rounded-full bg-neon-lime text-on-neon-lime font-label text-[14px] font-semibold flex items-center justify-center gap-1.5 lime-glow cursor-pointer hover:opacity-95 active:scale-[0.98] transition-all disabled:opacity-70"
            >
              <span className="material-symbols-outlined text-[18px]">download</span>
              <span>{updatingNative ? 'Updating…' : 'Install APK'}</span>
            </button>
          ) : apkUrl && updateInfo?.found ? (
            <a
              href={apkUrl}
              target="_blank"
              rel="noopener noreferrer"
              download={apkName}
              onClick={handleStartDownload}
              className="h-12 rounded-full bg-neon-lime text-on-neon-lime font-label text-[14px] font-semibold flex items-center justify-center gap-1.5 lime-glow hover:opacity-95 active:scale-[0.98] transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">download</span>
              <span>Download APK</span>
            </a>
          ) : (
            <button
              type="button"
              disabled={checking}
              onClick={() => onCheckUpdate(repoInput)}
              className="h-12 rounded-full bg-neon-lime text-on-neon-lime font-label text-[14px] font-semibold flex items-center justify-center gap-1.5 lime-glow cursor-pointer disabled:opacity-55 active:scale-[0.98] transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">sync</span>
              <span>{checking ? 'Checking…' : 'Check Updates'}</span>
            </button>
          )}
        </div>

        {/* Quiet Footer Controls for Manual Check & Source Repo */}
        <div className="pt-2 border-t border-outline-subtle/70 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-[12px]">
            <button
              type="button"
              onClick={() => setShowRepoEditor((prev) => !prev)}
              className="font-body text-on-surface-secondary hover:text-on-surface truncate cursor-pointer text-left"
            >
              Repo: {updateInfo?.repo || getSavedUpdateRepo()}
            </button>
            <div className="flex items-center gap-3 shrink-0">
              {hasUpdate && (
                <button
                  type="button"
                  disabled={checking}
                  onClick={() => onCheckUpdate(repoInput)}
                  className="font-label text-on-surface-secondary hover:text-neon-lime cursor-pointer disabled:opacity-50"
                >
                  {checking ? 'Checking…' : 'Recheck'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowRepoEditor((prev) => !prev)}
                className="font-label text-neon-lime cursor-pointer"
              >
                {showRepoEditor ? 'Hide' : 'Change'}
              </button>
            </div>
          </div>

          {showRepoEditor && (
            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={repoInput}
                onChange={(e) => setRepoInput(e.target.value)}
                placeholder="owner/repository"
                className="flex-1 min-w-0 bg-surface-secondary border border-outline-subtle rounded-xl px-3 py-2 font-mono text-mono-sm text-on-surface"
              />
              <button
                type="button"
                onClick={() => {
                  const saved = saveUpdateRepo(repoInput);
                  setRepoInput(saved);
                  setShowRepoEditor(false);
                  onCheckUpdate(saved);
                }}
                className="px-4 py-2 rounded-xl bg-neon-lime text-on-neon-lime font-label text-label-sm cursor-pointer shrink-0"
              >
                Save
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
