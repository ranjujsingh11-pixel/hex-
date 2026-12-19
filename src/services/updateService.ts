export interface AppUpdateInfo {
  currentVersion: string;
  latestVersion: string | null;
  latestTag: string | null;
  hasUpdate: boolean;
  found: boolean;
  repo: string;
  releaseName: string | null;
  releaseNotes: string;
  publishedAt: string | null;
  apkUrl: string | null;
  apkName: string | null;
  apkSizeBytes: number | null;
  releasePageUrl: string;
  checkedAt: string;
}

const REPO_STORAGE_KEY = 'nex_update_repo_v1';
const SNOOZE_TAG_KEY = 'nex_update_snoozed_tag_v1';
export const DEFAULT_UPDATE_REPO = 'ranjujsingh11-pixel/hex-';

interface NativeApkUpdaterPlugin {
  getAppInfo(): Promise<{ packageName: string; versionName: string; versionCode: number }>;
  downloadAndInstall(options: { url: string }): Promise<{ status: 'installing' | 'needs_permission' }>;
  addListener(
    eventName: 'downloadProgress',
    listener: (data: { percent: number; downloadedBytes: number; totalBytes: number }) => void
  ): Promise<{ remove: () => Promise<void> }>;
}

function getNativeApkUpdater(): NativeApkUpdaterPlugin | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    Capacitor?: {
      isNativePlatform?: () => boolean;
      Plugins?: { ApkUpdater?: NativeApkUpdaterPlugin };
    };
  };
  const plugin = win.Capacitor?.Plugins?.ApkUpdater;
  if (plugin && typeof plugin.downloadAndInstall === 'function') {
    return plugin;
  }
  return null;
}

export function isNativeApkUpdaterAvailable(): boolean {
  return getNativeApkUpdater() !== null;
}

export async function getNativeInstalledVersion(): Promise<string | null> {
  const plugin = getNativeApkUpdater();
  if (!plugin) return null;
  try {
    const info = await plugin.getAppInfo();
    return info.versionName ? info.versionName.trim().replace(/^v/i, '') : null;
  } catch {
    return null;
  }
}

export async function startInPlaceApkUpdate(
  apkUrl: string,
  onProgress?: (percent: number) => void
): Promise<'installing' | 'needs_permission'> {
  const plugin = getNativeApkUpdater();
  if (!plugin) {
    throw new Error('Native in-app updater is only available inside the Android APK.');
  }
  let listenerHandle: { remove: () => Promise<void> } | null = null;
  try {
    if (onProgress && typeof plugin.addListener === 'function') {
      listenerHandle = await plugin.addListener('downloadProgress', (data) => {
        if (typeof data.percent === 'number') {
          onProgress(Math.max(0, Math.min(100, Math.round(data.percent))));
        }
      });
    }
    const result = await plugin.downloadAndInstall({ url: apkUrl });
    return result?.status === 'needs_permission' ? 'needs_permission' : 'installing';
  } finally {
    if (listenerHandle) {
      await listenerHandle.remove().catch(() => {});
    }
  }
}

export function formatApkSize(bytes: number | null | undefined): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function isUpdateSnoozed(tag: string | null | undefined): boolean {
  if (!tag) return false;
  try {
    return localStorage.getItem(SNOOZE_TAG_KEY) === tag.trim();
  } catch {
    return false;
  }
}

export function snoozeUpdateTag(tag: string | null | undefined): void {
  if (!tag) return;
  try {
    localStorage.setItem(SNOOZE_TAG_KEY, tag.trim());
  } catch {
    // Ignore storage access errors
  }
}

export function clearSnoozedUpdate(): void {
  try {
    localStorage.removeItem(SNOOZE_TAG_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function getAppVersion(): string {
  return typeof __APP_VERSION__ !== 'undefined' && __APP_VERSION__ ? __APP_VERSION__ : '1.0.0';
}

export function getSavedUpdateRepo(): string {
  try {
    const saved = localStorage.getItem(REPO_STORAGE_KEY);
    if (saved && /^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/.test(saved.trim())) {
      return saved.trim();
    }
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_UPDATE_REPO;
}

export function saveUpdateRepo(repo: string): string {
  const clean = repo.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '').replace(/\/+$/, '');
  const valid = /^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/.test(clean) ? clean : DEFAULT_UPDATE_REPO;
  try {
    localStorage.setItem(REPO_STORAGE_KEY, valid);
  } catch {
    // Ignore storage access errors
  }
  return valid;
}

function normalizeVersionParts(ver: string): number[] {
  const clean = ver.trim().replace(/^v/i, '').split('-')[0];
  return clean
    .split('.')
    .map((p) => Number.parseInt(p.replace(/\D/g, ''), 10) || 0)
    .slice(0, 4);
}

export function compareVersions(a: string, b: string): number {
  const pa = normalizeVersionParts(a);
  const pb = normalizeVersionParts(b);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const va = pa[i] || 0;
    const vb = pb[i] || 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

interface RawReleasePayload {
  found: boolean;
  repo: string;
  latestTag: string | null;
  releaseName: string | null;
  releaseNotes: string;
  publishedAt: string | null;
  apkUrl: string | null;
  apkName?: string | null;
  apkSizeBytes?: number | null;
  releasePageUrl: string;
}

async function fetchDirectFromGitHub(repo: string): Promise<RawReleasePayload> {
  type GhRelease = {
    tag_name?: string;
    name?: string;
    body?: string;
    published_at?: string;
    html_url?: string;
    draft?: boolean;
    assets?: Array<{ name?: string; size?: number; browser_download_url?: string }>;
  };

  let data: GhRelease | null = null;
  const ghRes = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
    headers: { Accept: 'application/vnd.github+json' },
    cache: 'no-store',
  });

  if (ghRes.ok) {
    data = (await ghRes.json()) as GhRelease;
  } else if (ghRes.status === 404) {
    const listRes = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=10`, {
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
    });
    if (listRes.ok) {
      const list = (await listRes.json()) as GhRelease[];
      if (Array.isArray(list)) {
        data = list.find((r) => !r.draft && Boolean(r.tag_name)) || null;
      }
    }
  } else {
    throw new Error(`Unable to reach GitHub releases (${ghRes.status}).`);
  }

  if (!data) {
    return {
      found: false,
      repo,
      latestTag: null,
      releaseName: null,
      releaseNotes: '',
      publishedAt: null,
      apkUrl: null,
      apkName: null,
      apkSizeBytes: null,
      releasePageUrl: `https://github.com/${repo}/releases`,
    };
  }

  const assets = Array.isArray(data.assets) ? data.assets : [];
  const apkAsset = assets.find(
    (a) => typeof a.name === 'string' && a.name.toLowerCase().endsWith('.apk')
  );

  return {
    found: true,
    repo,
    latestTag: data.tag_name || null,
    releaseName: data.name || data.tag_name || null,
    releaseNotes: typeof data.body === 'string' ? data.body.slice(0, 1200) : '',
    publishedAt: data.published_at || null,
    apkUrl: apkAsset?.browser_download_url || null,
    apkName: apkAsset?.name || null,
    apkSizeBytes: typeof apkAsset?.size === 'number' ? apkAsset.size : null,
    releasePageUrl: data.html_url || `https://github.com/${repo}/releases`,
  };
}

export async function checkForAppUpdate(repoOverride?: string): Promise<AppUpdateInfo> {
  const nativeVersion = await getNativeInstalledVersion();
  const currentVersion = nativeVersion || getAppVersion();
  const repo = repoOverride ? saveUpdateRepo(repoOverride) : getSavedUpdateRepo();

  let payload: RawReleasePayload | null = null;
  try {
    const res = await fetch(
      `/api/app/update-check?repo=${encodeURIComponent(repo)}&_t=${Date.now()}`,
      { cache: 'no-store' }
    );
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      payload = (await res.json()) as RawReleasePayload;
    }
  } catch {
    // Ignore when running inside standalone APK without Express backend
  }

  if (!payload) {
    payload = await fetchDirectFromGitHub(repo);
  }

  const latestVersion = payload.latestTag
    ? payload.latestTag.trim().replace(/^v/i, '')
    : null;
  const hasUpdate = Boolean(
    payload.found && latestVersion && compareVersions(latestVersion, currentVersion) > 0
  );

  return {
    currentVersion,
    latestVersion,
    latestTag: payload.latestTag,
    hasUpdate,
    found: payload.found,
    repo: payload.repo,
    releaseName: payload.releaseName,
    releaseNotes: payload.releaseNotes,
    publishedAt: payload.publishedAt,
    apkUrl: payload.apkUrl,
    apkName: payload.apkName || null,
    apkSizeBytes: typeof payload.apkSizeBytes === 'number' ? payload.apkSizeBytes : null,
    releasePageUrl: payload.releasePageUrl,
    checkedAt: new Date().toISOString(),
  };
}

export async function refreshWebApp(): Promise<void> {
  try {
    if ('caches' in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((k) => window.caches.delete(k)));
    }
  } catch {
    // Ignore cache clear failures
  }
  window.location.reload();
}
