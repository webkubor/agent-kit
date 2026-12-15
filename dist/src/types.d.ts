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
export interface SkillRoot {
    agentId: string;
    label: string;
    dir: string;
    exists: boolean;
}
