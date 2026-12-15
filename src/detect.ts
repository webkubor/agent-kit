import { accessSync, constants, existsSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import type { AgentRuntime, DetectedAgent, LocalEnvironmentReport } from './types.js';
import { RUNTIMES } from './ui.js';
import {
  detectLocalBrowsers,
  readPreferredBrowser,
  resolveLocalBrowser,
  type DetectBrowserOptions,
  type ResolveBrowserOptions,
} from './browsers.js';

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

export function expandHome(p: string, homeDir = process.env.HOME ?? homedir()): string {
  if (p === '~') return homeDir;
  if (p.startsWith('~/')) return join(homeDir, p.slice(2));
  return resolve(p);
}

function findExecutable(bin: string, pathEnv: string): string | null {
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

function mtimeSec(p: string): number | null {
  try {
    return Math.floor(statSync(p).mtimeMs / 1000);
  } catch {
    return null;
  }
}

export function detectLocalAgents(options: DetectOptions = {}): DetectedAgent[] {
  const homeDir = options.homeDir ?? process.env.HOME ?? homedir();
  const pathEnv = options.pathEnv ?? process.env.PATH ?? '';
  const runtimes = options.runtimes ?? RUNTIMES;

  const list = runtimes.map((rt): DetectedAgent => {
    const configDir = expandHome(rt.configDir, homeDir);
    const skillsDir = expandHome(rt.skillsDir, homeDir);
    const mcpConfig = expandHome(rt.mcpConfig, homeDir);
    const cliPath = findExecutable(rt.cli, pathEnv);
    const cliFound = cliPath !== null;
    const configExists = existsSync(configDir);
    const skillsExists = existsSync(skillsDir);
    const mcpExists = existsSync(mcpConfig);
    const installed = cliFound || configExists || skillsExists || mcpExists;

    const times = [
      mtimeSec(configDir),
      mtimeSec(skillsDir),
      mtimeSec(mcpConfig),
      rt.sessionDir ? mtimeSec(expandHome(rt.sessionDir, homeDir)) : null,
    ].filter((t): t is number => t !== null);

    return {
      id: rt.id,
      name: rt.name,
      cli: rt.cli,
      color: rt.color,
      icon: rt.icon,
      installed,
      cliFound,
      cliPath,
      configDir,
      configExists,
      skillsDir,
      skillsExists,
      mcpConfig,
      mcpExists,
      lastActiveAt: times.length ? Math.max(...times) : null,
    };
  });

  return list.sort((a, b) => Number(b.installed) - Number(a.installed) || (b.lastActiveAt ?? 0) - (a.lastActiveAt ?? 0));
}

/** Unified local environment probe: detects AI agents and automation browsers together. */
export function detectLocalEnvironment(options: DetectEnvironmentOptions = {}): LocalEnvironmentReport {
  const agents = detectLocalAgents(options);
  const browsers = detectLocalBrowsers(options);
  const savedPreferred = options.browserSelection?.preferredId === undefined
    ? readPreferredBrowser({ homeDir: options.homeDir })
    : options.browserSelection.preferredId;
  const browserDecision = resolveLocalBrowser(browsers, {
    ...options.browserSelection,
    preferredId: savedPreferred,
  });
  return { agents, browsers, browserDecision };
}
