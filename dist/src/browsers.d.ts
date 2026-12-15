import type { BrowserKind, BrowserSelectionDecision, BrowserSpec, DetectedBrowser } from './types.js';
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
/** Detect installed automation browsers, agent browser CLIs, fingerprint browsers, and Playwright kernels. */
export declare function detectLocalBrowsers(options?: DetectBrowserOptions): DetectedBrowser[];
/**
 * Resolve which browser to use from detected browsers:
 * - 0 installed -> status: 'none'
 * - preferredId matches an installed candidate -> status: 'auto' (reason: 'preferred')
 * - 1 installed -> status: 'auto' (reason: 'single-installed')
 * - multiple installed & interactive -> status: 'choose' (returns candidates + recommended)
 * - multiple installed & non-interactive -> status: 'auto' (reason: 'non-interactive-default')
 */
export declare function resolveLocalBrowser(browsers: readonly DetectedBrowser[], options?: ResolveBrowserOptions): BrowserSelectionDecision;
/** Read the user's saved default browser ID (if any). */
export declare function readPreferredBrowser(options?: {
    homeDir?: string;
    configPath?: string;
}): string | null;
/** Persist the user's chosen default browser ID atomically. */
export declare function savePreferredBrowser(browserId: string, options?: {
    homeDir?: string;
    configPath?: string;
}): string;
