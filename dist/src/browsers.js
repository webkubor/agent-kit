import { accessSync, constants, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, dirname, join, resolve } from 'node:path';
import { BROWSERS, getBrowser } from './ui.js';
function expandHome(p, homeDir) {
    if (p === '~')
        return homeDir;
    if (p.startsWith('~/'))
        return join(homeDir, p.slice(2));
    return resolve(p);
}
function findInPath(bin, pathEnv) {
    for (const dir of pathEnv.split(delimiter)) {
        if (!dir)
            continue;
        const candidate = join(dir, bin);
        try {
            accessSync(candidate, constants.X_OK);
            if (statSync(candidate).isFile())
                return candidate;
        }
        catch {
            // ignore missing/non-executable entries
        }
    }
    return null;
}
function findPlaywrightChromium(homeDir, platform) {
    const cacheDir = platform === 'darwin'
        ? join(homeDir, 'Library', 'Caches', 'ms-playwright')
        : join(homeDir, '.cache', 'ms-playwright');
    if (!existsSync(cacheDir))
        return null;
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
                if (existsSync(candidate))
                    return candidate;
            }
        }
    }
    catch {
        // ignore unreadable cache
    }
    return null;
}
function platformPaths(spec, platform) {
    if (platform === 'darwin')
        return spec.darwinPaths ?? [];
    if (platform === 'win32')
        return spec.win32Paths ?? [];
    return spec.linuxPaths ?? [];
}
/** Detect installed automation browsers, agent browser CLIs, fingerprint browsers, and Playwright kernels. */
export function detectLocalBrowsers(options = {}) {
    const homeDir = options.homeDir ?? process.env.HOME ?? homedir();
    const pathEnv = options.pathEnv ?? process.env.PATH ?? '';
    const platform = options.platform ?? process.platform;
    const specs = options.browsers ?? BROWSERS;
    const list = specs.map((spec) => {
        let foundPath = null;
        if (spec.cli) {
            foundPath = findInPath(spec.cli, pathEnv);
        }
        if (!foundPath && spec.aliases) {
            for (const alias of spec.aliases) {
                foundPath = findInPath(alias, pathEnv);
                if (foundPath)
                    break;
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
export function resolveLocalBrowser(browsers, options = {}) {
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
function defaultPrefsPath(homeDir = process.env.HOME ?? homedir()) {
    return join(homeDir, '.config', 'agent-kit', 'preferences.json');
}
/** Read the user's saved default browser ID (if any). */
export function readPreferredBrowser(options = {}) {
    const file = options.configPath ?? defaultPrefsPath(options.homeDir);
    if (!existsSync(file))
        return null;
    try {
        const parsed = JSON.parse(readFileSync(file, 'utf8'));
        return typeof parsed.browserId === 'string' && parsed.browserId.trim() ? parsed.browserId.trim() : null;
    }
    catch {
        return null;
    }
}
/** Persist the user's chosen default browser ID atomically. */
export function savePreferredBrowser(browserId, options = {}) {
    const file = options.configPath ?? defaultPrefsPath(options.homeDir);
    const canonical = getBrowser(browserId)?.id ?? browserId.trim().toLowerCase();
    let existing = {};
    if (existsSync(file)) {
        try {
            const parsed = JSON.parse(readFileSync(file, 'utf8'));
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed))
                existing = parsed;
        }
        catch {
            existing = {};
        }
    }
    mkdirSync(dirname(file), { recursive: true });
    const tmp = `${file}.tmp.${process.pid}`;
    writeFileSync(tmp, `${JSON.stringify({ ...existing, browserId: canonical }, null, 2)}\n`, 'utf8');
    renameSync(tmp, file);
    return file;
}
