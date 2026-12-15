import type { AgentRuntime } from './types.js';
export declare const RUNTIMES: readonly AgentRuntime[];
export declare function getRuntime(id: string): AgentRuntime | undefined;
export declare function getAgentColor(id: string): string;
/** Generate a crisp offline SVG monogram badge for any agent (guaranteed fallback). */
export declare function getAgentBadgeSvg(id: string, size?: number): string;
export declare function getAgentBadgeDataUrl(id: string, size?: number): string;
