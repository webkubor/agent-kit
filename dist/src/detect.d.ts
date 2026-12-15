import type { AgentRuntime, DetectedAgent } from './types.js';
export interface DetectOptions {
    homeDir?: string;
    pathEnv?: string;
    runtimes?: readonly AgentRuntime[];
}
export declare function expandHome(p: string, homeDir?: string): string;
export declare function detectLocalAgents(options?: DetectOptions): DetectedAgent[];
