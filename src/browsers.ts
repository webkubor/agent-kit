import { accessSync, constants, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, dirname, join, resolve } from 'node:path';
import type { BrowserKind, BrowserSelectionDecision, BrowserSpec, DetectedBrowser } from './types.js';
import { BROWSERS, getBrowser } from './ui.js';

export interface DetectBrowserOptions {
  homeDir?: string;
  pathEnv?: string;
  platform?: NodeJS.Platform;
  browsers?: readonly BrowserSpec[];
}

export interface ResolveBrowserOptions {
  /** Explicit user choice or saved preference ID / alias (e.g. "lite-browser", "chrome"). */
  preferredId?: string | null;
  /** When true (default), multiple installed browsers return status='choose' for the UI/CLI to prompt the user. When false (CI), auto-picks highest priority. */
  interactive?: boolean;
  /** Filter candidates to CDP-capable browsers only. */
  requireCdp?: boolean;
  /** Filter candidates to headless-capable browsers only. */
  requireHeadless?: boolean;
  /** Optional allowlist of browser kinds (e.g. ['agent-cli', 'fingerprint']). */
  kinds?: readonly BrowserKind[];
}

function expandHome(p: string, homeDir: string): string {
  if (p === '~') return homeDir;
  if (p.startsWith('~/')) return join(homeDir, p.slice(2));
  return resolve(p);
}

function findInPath(bin: string, pathEnv: string): string | null {
  for (const dir of pathEnv.split(delimiter)) {
    if (!dir) continue;
    const candidate = join(dir, bin);
    try {
      accessSync(candidate, constants.X_OK);
      if (statSync(candidate).isFile()) return candidate;
    } catch {
      // ignore missing/non-executable entries
    }
  }
  return null;
}

function findPlaywrightChromium(homeDir: string, platform: NodeJS.Platform): string | null {
  const cacheDir = platform === 'darwin'
    ? join(homeDir, 'Library', 'Caches', 'ms-playwright')
    : join(homeDir, '.cache', 'ms-playwright');
  if (!existsSync(cacheDir)) return null;
  try {
    const dirs = readdirSync(cacheDir)
      .filter((name) => name.startsWith('chromium-'))
      .sort()
      .reverse();
    for (const dir of dirs) {
      const base = join(cacheDir, dir);
      const candidates = [
        join(base, 'chrome-mac-arm64', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'),
        join(base, 'chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'),
        join(base, 'chrome-linux', 'chrome'),
        join(base, 'chrome-win', 'chrome.exe'),
      ];
      for (const candidate of candidates) {
        if (existsSync(candidate)) return candidate;
      }
    }
  } catch {
    // ignore unreadable cache
  }
  return null;
}

function platformPaths(spec: BrowserSpec, platform: NodeJS.Platform): readonly string[] {
  if (platform === 'darwin') return spec.darwinPaths ?? [];
  if (platform === 'win32') return spec.win32Paths ?? [];
  return spec.linuxPaths ?? [];
}

/** Detect installed automation browsers, agent browser CLIs, fingerprint browsers, and Playwright kernels. */
export function detectLocalBrowsers(options: DetectBrowserOptions = {}): DetectedBrowser[] {
  const homeDir = options.homeDir ?? process.env.HOME ?? homedir();
  const pathEnv = options.pathEnv ?? process.env.PATH ?? '';
  const platform = options.platform ?? process.platform;
  const specs = options.browsers ?? BROWSERS;

  const list = specs.map((spec): DetectedBrowser => {
    let foundPath: string | null = null;

    if (spec.cli) {
      foundPath = findInPath(spec.cli, pathEnv);
    }
    if (!foundPath && spec.aliases) {
      for (const alias of spec.aliases) {
        foundPath = findInPath(alias, pathEnv);
        if (foundPath) break;
      }
    }
    if (!foundPath) {
      for (const raw of platformPaths(spec, platform)) {
        const expanded = expandHome(raw, homeDir);
        if (existsSync(expanded)) {
          foundPath = expanded;
          break;
        }
      }
    }
    if (!foundPath && spec.playwrightCache) {
      foundPath = findPlaywrightChromium(homeDir, platform);
    }

    return {
      id: spec.id,
      name: spec.name,
      kind: spec.kind,
      color: spec.color,
      installed: foundPath !== null,
      path: foundPath,
      cdpCapable: spec.cdpCapable,
      supportsHeadless: spec.supportsHeadless,
      supportsProfile: spec.supportsProfile,
      priority: spec.priority,
    };
  });

  return list.sort((a, b) => Number(b.installed) - Number(a.installed) || b.priority - a.priority);
}

/**
 * Resolve which browser to use from detected browsers:
 * - 0 installed -> status: 'none'
 * - preferredId matches an installed candidate -> status: 'auto' (reason: 'preferred')
 * - 1 installed -> status: 'auto' (reason: 'single-installed')
 * - multiple installed & interactive -> status: 'choose' (returns candidates + recommended)
 * - multiple installed & non-interactive -> status: 'auto' (reason: 'non-interactive-default')
 */
export function resolveLocalBrowser(
  browsers: readonly DetectedBrowser[],
  options: ResolveBrowserOptions = {},
): BrowserSelectionDecision {
  const candidates = browsers
    .filter((b) => b.installed)
    .filter((b) => (options.requireCdp ? b.cdpCapable : true))
    .filter((b) => (options.requireHeadless ? b.supportsHeadless : true))
    .filter((b) => (options.kinds && options.kinds.length > 0 ? options.kinds.includes(b.kind) : true))
    .sort((a, b) => b.priority - a.priority);

  const recommended = candidates[0];
  if (!recommended) {
    return { status: 'none', selected: null, recommended: null, candidates: [] };
  }

  if (options.preferredId) {
    const canonical = getBrowser(options.preferredId)?.id ?? options.preferredId.trim().toLowerCase();
    const matched = candidates.find((b) => b.id === canonical);
    if (matched) {
      return { status: 'auto', selected: matched, recommended, candidates, reason: 'preferred' };
    }
  }

  if (candidates.length === 1) {
    return { status: 'auto', selected: recommended, recommended, candidates, reason: 'single-installed' };
  }

  const interactive = options.interactive ?? true;
  if (!interactive) {
    return { status: 'auto', selected: recommended, recommended, candidates, reason: 'non-interactive-default' };
  }

  return { status: 'choose', selected: null, recommended, candidates };
}

function defaultPrefsPath(homeDir = process.env.HOME ?? homedir()): string {
  return join(homeDir, '.config', 'agent-kit', 'preferences.json');
}

/** Read the user's saved default browser ID (if any). */
export function readPreferredBrowser(options: { homeDir?: string; configPath?: string } = {}): string | null {
  const file = options.configPath ?? defaultPrefsPath(options.homeDir);
  if (!existsSync(file)) return null;
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8')) as { browserId?: unknown };
    return typeof parsed.browserId === 'string' && parsed.browserId.trim() ? parsed.browserId.trim() : null;
  } catch {
    return null;
  }
}

/** Persist the user's chosen default browser ID atomically. */
export function savePreferredBrowser(browserId: string, options: { homeDir?: string; configPath?: string } = {}): string {
  const file = options.configPath ?? defaultPrefsPath(options.homeDir);
  const canonical = getBrowser(browserId)?.id ?? browserId.trim().toLowerCase();
  let existing: Record<string, unknown> = {};
  if (existsSync(file)) {
    try {
      const parsed = JSON.parse(readFileSync(file, 'utf8'));
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) existing = parsed as Record<string, unknown>;
    } catch {
      existing = {};
    }
  }
  mkdirSync(dirname(file), { recursive: true });
  const tmp = `${file}.tmp.${process.pid}`;
  writeFileSync(tmp, `${JSON.stringify({ ...existing, browserId: canonical }, null, 2)}\n`, 'utf8');
  renameSync(tmp, file);
  return file;
}
