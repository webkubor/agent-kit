export interface AgentBrandStyle {
    surfaceBg: string;
    accentFg: string;
    glyph: string;
    borderChar: string;
    tag: string;
}
export interface AgentRuntime {
    id: string;
    name: string;
    cli: string;
    color: string;
    icon: string;
    configDir: string;
    skillsDir: string;
    mcpConfig: string;
    mcpKey: string;
    mcpFormat: 'json' | 'toml';
    sessionDir?: string;
    profiles?: boolean;
    style?: AgentBrandStyle;
}
export interface DetectedAgent {
    id: string;
    name: string;
    cli: string;
    color: string;
    icon: string;
    installed: boolean;
    cliFound: boolean;
    cliPath: string | null;
    configDir: string;
    configExists: boolean;
    skillsDir: string;
    skillsExists: boolean;
    mcpConfig: string;
    mcpExists: boolean;
    lastActiveAt: number | null;
}
export interface McpServerSpec {
    command: string;
    args?: string[];
    env?: Record<string, string>;
    url?: string;
}
export interface McpInstallOptions {
    homeDir?: string;
    dryRun?: boolean;
    backup?: boolean;
}
export interface McpInstallResult {
    agentId: string;
    serverName: string;
    configPath: string;
    backupPath: string | null;
    status: 'installed' | 'updated' | 'dry-run' | 'unsupported-format';
}
export interface McpUninstallResult {
    agentId: string;
    serverName: string;
    configPath: string;
    backupPath: string | null;
    status: 'removed' | 'not-found' | 'dry-run' | 'unsupported-format';
}
export interface SkillRoot {
    agentId: string;
    label: string;
    dir: string;
    exists: boolean;
}
export interface SkillInstallOptions {
    homeDir?: string;
    agentIds?: readonly string[];
    onlyInstalled?: boolean;
    includeProfiles?: boolean;
    dryRun?: boolean;
    runtimes?: readonly AgentRuntime[];
}
export interface SkillAction {
    agentId: string;
    label: string;
    path: string;
    status: 'installed' | 'updated' | 'unchanged' | 'removed' | 'dry-run';
}
export interface MarkedBlockOptions {
    dryRun?: boolean;
}
export interface MarkedBlockResult {
    path: string;
    status: 'created' | 'updated' | 'unchanged' | 'deduped' | 'dry-run';
    dedupedCount: number;
    hasStaleLegacyCopy: boolean;
}
export type BrowserKind = 'agent-cli' | 'fingerprint' | 'system-browser' | 'headless-kernel';
export interface BrowserSpec {
    id: string;
    name: string;
    kind: BrowserKind;
    color: string;
    cli?: string;
    aliases?: readonly string[];
    cdpCapable: boolean;
    supportsHeadless: boolean;
    supportsProfile: boolean;
    priority: number;
    darwinPaths?: readonly string[];
    linuxPaths?: readonly string[];
    win32Paths?: readonly string[];
    playwrightCache?: boolean;
}
export interface DetectedBrowser {
    id: string;
    name: string;
    kind: BrowserKind;
    color: string;
    installed: boolean;
    path: string | null;
    cdpCapable: boolean;
    supportsHeadless: boolean;
    supportsProfile: boolean;
    priority: number;
}
export type BrowserSelectionDecision = {
    status: 'none';
    selected: null;
    recommended: null;
    candidates: DetectedBrowser[];
} | {
    status: 'auto';
    selected: DetectedBrowser;
    recommended: DetectedBrowser;
    candidates: DetectedBrowser[];
    reason: 'single-installed' | 'preferred' | 'non-interactive-default';
} | {
    status: 'choose';
    selected: null;
    recommended: DetectedBrowser;
    candidates: DetectedBrowser[];
};
export interface LocalEnvironmentReport {
    agents: DetectedAgent[];
    browsers: DetectedBrowser[];
    browserDecision: BrowserSelectionDecision;
}
