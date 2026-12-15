import type { McpInstallOptions, McpInstallResult, McpServerSpec } from './types.js';
export declare function readMcpServers(agentId: string, homeDir?: string): Record<string, McpServerSpec>;
export declare function installMcpServer(agentId: string, serverName: string, spec: McpServerSpec, options?: McpInstallOptions): McpInstallResult;
