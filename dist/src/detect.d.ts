import type { AgentRuntime, DetectedAgent, LocalEnvironmentReport } from './types.js';
import { type DetectBrowserOptions, type ResolveBrowserOptions } from './browsers.js';
export { detectLocalBrowsers, readPreferredBrowser, resolveLocalBrowser, savePreferredBrowser } from './browsers.js';
export type { DetectBrowserOptions, ResolveBrowserOptions } from './browsers.js';
export interface DetectOptions {
    homeDir?: string;
    pathEnv?: string;
    runtimes?: readonly AgentRuntime[];
}
export interface DetectEnvironmentOptions extends DetectOptions, DetectBrowserOptions {
    browserSelection?: ResolveBrowserOptions;
}
export declare function expandHome(p: string, homeDir?: string): string;
export declare function detectLocalAgents(options?: DetectOptions): DetectedAgent[];
/** Unified local environment probe: detects AI agents and automation browsers together. */
export declare function detectLocalEnvironment(options?: DetectEnvironmentOptions): LocalEnvironmentReport;
