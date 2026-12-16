import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync, } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { detectLocalAgents, expandHome } from './detect.js';
import { RUNTIMES } from './ui.js';
export function getSkillRoots(options = {}) {
    const homeDir = options.homeDir ?? process.env.HOME ?? homedir();
    const runtimes = options.runtimes ?? RUNTIMES;
    const includeProfiles = options.includeProfiles !== false;
    const out = [];
    for (const rt of runtimes) {
        if (options.only && rt.id !== options.only)
            continue;
        const dir = expandHome(rt.skillsDir, homeDir);
        out.push({ agentId: rt.id, label: rt.id, dir, exists: existsSync(dir) });
        if (includeProfiles && rt.profiles) {
            const profilesRoot = join(expandHome(rt.configDir, homeDir), 'profiles');
            if (existsSync(profilesRoot)) {
                for (const entry of readdirSync(profilesRoot).sort()) {
                    if (entry.startsWith('.'))
                        continue;
                    const profileDir = join(profilesRoot, entry);
                    try {
                        if (!statSync(profileDir).isDirectory())
                            continue;
                    }
                    catch {
                        continue;
                    }
                    const skillsDir = join(profileDir, 'skills');
                    out.push({
                        agentId: rt.id,
                        label: `${rt.id}:${entry}`,
                        dir: skillsDir,
                        exists: existsSync(skillsDir),
                    });
                }
            }
        }
    }
    return out;
}
function atomicWriteText(targetPath, content) {
    mkdirSync(dirname(targetPath), { recursive: true });
    const tmpPath = `${targetPath}.tmp-${process.pid}`;
    writeFileSync(tmpPath, content, 'utf8');
    renameSync(tmpPath, targetPath);
}
function selectTargetSkillRoots(options) {
    const homeDir = options.homeDir ?? process.env.HOME ?? homedir();
    const runtimes = options.runtimes ?? RUNTIMES;
    const allRoots = getSkillRoots({
        homeDir,
        includeProfiles: options.includeProfiles,
        runtimes,
    });
    if (options.agentIds && options.agentIds.length > 0) {
        const allowed = new Set(options.agentIds.map((id) => id.trim().toLowerCase()));
        return allRoots.filter((r) => allowed.has(r.agentId));
    }
    if (options.onlyInstalled !== false) {
        const installedIds = new Set(detectLocalAgents({ homeDir, runtimes })
            .filter((a) => a.installed)
            .map((a) => a.id));
        return allRoots.filter((r) => installedIds.has(r.agentId));
    }
    return allRoots;
}
/**
 * Install or update `<skillsDir>/<skillName>/SKILL.md` across selected/detected agents.
 */
export function installSkill(skillName, content, options = {}) {
    const roots = selectTargetSkillRoots(options);
    const actions = [];
    for (const root of roots) {
        const dest = join(root.dir, skillName, 'SKILL.md');
        const existed = existsSync(dest);
        if (existed && readFileSync(dest, 'utf8') === content) {
            actions.push({ agentId: root.agentId, label: root.label, path: dest, status: 'unchanged' });
            continue;
        }
        if (options.dryRun) {
            actions.push({ agentId: root.agentId, label: root.label, path: dest, status: 'dry-run' });
            continue;
        }
        atomicWriteText(dest, content);
        actions.push({
            agentId: root.agentId,
            label: root.label,
            path: dest,
            status: existed ? 'updated' : 'installed',
        });
    }
    return actions;
}
/**
 * Remove `<skillsDir>/<skillName>` from selected/detected agents without touching other skills.
 */
export function uninstallSkill(skillName, options = {}) {
    const roots = selectTargetSkillRoots(options);
    const actions = [];
    for (const root of roots) {
        const skillDir = join(root.dir, skillName);
        const dest = join(skillDir, 'SKILL.md');
        if (!existsSync(skillDir))
            continue;
        if (options.dryRun) {
            actions.push({ agentId: root.agentId, label: root.label, path: dest, status: 'dry-run' });
            continue;
        }
        rmSync(skillDir, { recursive: true, force: true });
        actions.push({ agentId: root.agentId, label: root.label, path: dest, status: 'removed' });
    }
    return actions;
}
/**
 * Idempotently upsert a marked block (`<!-- <markerId>:begin --> ... <!-- <markerId>:end -->`)
 * into shared instruction files (e.g. `~/.clauderules`, `AGENTS.md`).
 *
 * Strips any exact unmarked duplicate copies outside the block without disturbing user text,
 * and flags `hasStaleLegacyCopy` if an older copy sharing the same first heading line remains.
 */
export function upsertMarkedBlock(filePath, markerId, content, options = {}) {
    const begin = `<!-- ${markerId}:begin -->`;
    const end = `<!-- ${markerId}:end -->`;
    const trimmed = content.trim();
    const block = `${begin}\n${trimmed}\n${end}\n`;
    if (!existsSync(filePath)) {
        if (options.dryRun) {
            return { path: filePath, status: 'dry-run', dedupedCount: 0, hasStaleLegacyCopy: false };
        }
        atomicWriteText(filePath, block);
        return { path: filePath, status: 'created', dedupedCount: 0, hasStaleLegacyCopy: false };
    }
    const original = readFileSync(filePath, 'utf8');
    let outside = original;
    const beginIdx = outside.indexOf(begin);
    const endIdx = outside.indexOf(end);
    if (beginIdx !== -1 && endIdx !== -1 && beginIdx < endIdx) {
        outside = outside.slice(0, beginIdx) + outside.slice(endIdx + end.length);
    }
    let dedupedCount = 0;
    if (trimmed) {
        while (dedupedCount < 20) {
            const idx = outside.indexOf(trimmed);
            if (idx === -1)
                break;
            outside = outside.slice(0, idx) + outside.slice(idx + trimmed.length);
            dedupedCount += 1;
        }
    }
    const firstLine = (trimmed.split('\n')[0] ?? '').trim();
    const hasStaleLegacyCopy = Boolean(firstLine && outside.includes(firstLine));
    const cleanOutside = outside.replace(/\n{3,}/g, '\n\n').trim();
    const nextContent = cleanOutside ? `${cleanOutside}\n\n${block}` : block;
    if (nextContent === original) {
        return { path: filePath, status: 'unchanged', dedupedCount: 0, hasStaleLegacyCopy };
    }
    if (options.dryRun) {
        return { path: filePath, status: 'dry-run', dedupedCount, hasStaleLegacyCopy };
    }
    atomicWriteText(filePath, nextContent);
    return {
        path: filePath,
        status: dedupedCount > 0 ? 'deduped' : 'updated',
        dedupedCount,
        hasStaleLegacyCopy,
    };
}
