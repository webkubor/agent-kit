import type { AgentRuntime, MarkedBlockOptions, MarkedBlockResult, SkillAction, SkillInstallOptions, SkillRoot } from './types.js';
export interface SkillRootOptions {
    homeDir?: string;
    only?: string;
    includeProfiles?: boolean;
    runtimes?: readonly AgentRuntime[];
}
export declare function getSkillRoots(options?: SkillRootOptions): SkillRoot[];
/**
 * Install or update `<skillsDir>/<skillName>/SKILL.md` across selected/detected agents.
 */
export declare function installSkill(skillName: string, content: string, options?: SkillInstallOptions): SkillAction[];
/**
 * Remove `<skillsDir>/<skillName>` from selected/detected agents without touching other skills.
 */
export declare function uninstallSkill(skillName: string, options?: SkillInstallOptions): SkillAction[];
/**
 * Idempotently upsert a marked block (`<!-- <markerId>:begin --> ... <!-- <markerId>:end -->`)
 * into shared instruction files (e.g. `~/.clauderules`, `AGENTS.md`).
 *
 * Strips any exact unmarked duplicate copies outside the block without disturbing user text,
 * and flags `hasStaleLegacyCopy` if an older copy sharing the same first heading line remains.
 */
export declare function upsertMarkedBlock(filePath: string, markerId: string, content: string, options?: MarkedBlockOptions): MarkedBlockResult;
