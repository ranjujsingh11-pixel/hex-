import { useState } from 'react';
import {
  getAppVersion,
  getSavedUpdateRepo,
  refreshWebApp,
  saveUpdateRepo,
  type AppUpdateInfo,
} from '../services/updateService';
import { NexLogo } from './NexLogo';

interface AppUpdateModalProps {
  open: boolean;
  updateInfo: AppUpdateInfo | null;
  checking: boolean;
  error: string | null;
  onCheckUpdate: (repo?: string) => void;
  onClose: () => void;
}

function formatPublishedDate(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', {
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
  onClose,
}: AppUpdateModalProps) {
  const [repoInput, setRepoInput] = useState(() => getSavedUpdateRepo());
  const [showRepoEditor, setShowRepoEditor] = useState(false);

  if (!open) return null;

  const currentVersion = updateInfo?.currentVersion || getAppVersion();
  const hasUpdate = Boolean(updateInfo?.hasUpdate);
  const apkUrl = updateInfo?.apkUrl || null;
  const releasePageUrl =
    updateInfo?.releasePageUrl || `https://github.com/${getSavedUpdateRepo()}/releases`;
  const publishedLabel = formatPublishedDate(updateInfo?.publishedAt || null);

  return (
    <div
      className="fixed inset-0 z-50 bg-surface/80 backdrop-blur-md flex items-end justify-center p-gutter-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="App Updates"
        className="w-full max-w-md max-h-[85vh] overflow-y-auto bg-surface-card border border-outline rounded-xl p-gutter-xl flex flex-col gap-gutter-md glass-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <NexLogo size={34} />
            <div className="flex flex-col">
              <span className="font-label text-label-sm text-neon-lime uppercase tracking-wider">
                NEX Releases
              </span>
              <h2 className="font-headline text-headline-md text-on-surface">App Updates</h2>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-surface-elevated text-on-surface-secondary hover:text-on-surface flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md">close</span>
          </button>
        </div>

        {/* Version Comparison Card */}
        <div className="rounded-lg bg-surface-secondary border border-outline-subtle p-gutter-lg flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between">
            <span className="font-body text-body-sm text-on-surface-secondary">
              Installed Version
            </span>
            <span className="font-mono text-mono-sm text-on-surface">v{currentVersion}</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="font-body text-body-sm text-on-surface-secondary">
              Latest Release
            </span>
            <span
              className={`font-mono text-mono-sm ${
                hasUpdate ? 'text-neon-lime' : 'text-soft-lavender'
              }`}
            >
              {checking
                ? 'Checking…'
                : updateInfo?.latestTag
                ? updateInfo.latestTag
                : updateInfo?.found === false
                ? 'No release yet'
                : 'Not checked'}
            </span>
          </div>

          {publishedLabel && (
            <div className="flex items-center justify-between">
              <span className="font-body text-body-sm text-on-surface-secondary">Published</span>
              <span className="font-body text-body-sm text-on-surface-secondary">
                {publishedLabel}
              </span>
            </div>
          )}

          <div className="pt-gutter-xs border-t border-outline-subtle flex items-center justify-between gap-gutter-sm">
            <span
              className={`font-label text-label-sm ${
                hasUpdate ? 'text-neon-lime' : 'text-on-surface-secondary'
              }`}
            >
              {hasUpdate
                ? `Update ${updateInfo?.latestTag} is ready to install`
                : updateInfo?.found
                ? 'You are on the latest version'
                : updateInfo?.found === false
                ? 'Publish a release on GitHub to enable updates'
                : 'Tap Check for Updates to fetch latest release'}
            </span>
          </div>
        </div>

        {error && (
          <div className="rounded-md bg-surface-secondary border border-outline px-gutter-md py-gutter-sm font-body text-body-sm text-coral">
            {error}
          </div>
        )}

        {updateInfo?.releaseNotes && (
          <div className="rounded-md bg-surface-secondary border border-outline-subtle p-gutter-md flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface-secondary uppercase tracking-wider">
              What’s New
            </span>
            <p className="font-body text-body-sm text-on-surface whitespace-pre-line">
              {updateInfo.releaseNotes}
            </p>
          </div>
        )}

        {/* Primary Update / Download Actions */}
        <div className="flex flex-col gap-gutter-sm">
          {apkUrl && (
            <a
              href={apkUrl}
              target="_blank"
              rel="noopener noreferrer"
              download
              className="w-full py-gutter-md rounded-full bg-neon-lime text-on-neon-lime font-label text-label-lg flex items-center justify-center gap-gutter-xs hover:opacity-95 transition-opacity"
            >
              <span className="material-symbols-outlined text-title-md">download</span>
              <span>
                {hasUpdate
                  ? `Update to ${updateInfo?.latestTag} (APK)`
                  : 'Download Latest APK'}
              </span>
            </a>
          )}

          <div className="grid grid-cols-2 gap-gutter-sm">
            <button
              type="button"
              disabled={checking}
              onClick={() => onCheckUpdate(repoInput)}
              className="w-full py-gutter-md rounded-full bg-neon-lime-container text-on-neon-lime-container font-label text-label-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-title-sm">sync</span>
              <span>{checking ? 'Checking…' : 'Check Updates'}</span>
            </button>

            <button
              type="button"
              onClick={() => void refreshWebApp()}
              className="w-full py-gutter-md rounded-full bg-surface-elevated text-on-surface font-label text-label-sm flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-90"
            >
              <span className="material-symbols-outlined text-title-sm">refresh</span>
              <span>Refresh Web</span>
            </button>
          </div>

          <a
            href={releasePageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-gutter-sm text-center font-label text-label-sm text-on-surface-secondary hover:text-neon-lime transition-colors"
          >
            View Releases on GitHub
          </a>
        </div>

        {/* Configurable GitHub Source Repo */}
        <div className="pt-gutter-xs border-t border-outline-subtle flex flex-col gap-gutter-xs">
          <button
            type="button"
            onClick={() => setShowRepoEditor((prev) => !prev)}
            className="flex items-center justify-between text-left font-body text-body-sm text-on-surface-secondary hover:text-on-surface cursor-pointer"
          >
            <span>Source Repo: {updateInfo?.repo || getSavedUpdateRepo()}</span>
            <span className="text-neon-lime font-label text-label-sm">
              {showRepoEditor ? 'Hide' : 'Change'}
            </span>
          </button>

          {showRepoEditor && (
            <div className="flex items-center gap-gutter-xs pt-gutter-xs">
              <input
                type="text"
                value={repoInput}
                onChange={(e) => setRepoInput(e.target.value)}
                placeholder="owner/repository"
                className="flex-1 bg-surface-secondary border border-outline-subtle rounded-md px-gutter-md py-gutter-xs font-mono text-mono-sm text-on-surface"
              />
              <button
                type="button"
                onClick={() => {
                  const saved = saveUpdateRepo(repoInput);
                  setRepoInput(saved);
                  setShowRepoEditor(false);
                  onCheckUpdate(saved);
                }}
                className="px-gutter-md py-gutter-xs rounded-md bg-neon-lime text-on-neon-lime font-label text-label-sm cursor-pointer"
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
