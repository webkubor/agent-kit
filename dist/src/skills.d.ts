import type { AgentRuntime, SkillRoot } from './types.js';
export interface SkillRootOptions {
    homeDir?: string;
    only?: string;
    runtimes?: readonly AgentRuntime[];
}
export declare function getSkillRoots(options?: SkillRootOptions): SkillRoot[];
