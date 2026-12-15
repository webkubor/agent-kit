import { existsSync, readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { expandHome } from './detect.js';
import { RUNTIMES } from './ui.js';
export function getSkillRoots(options = {}) {
    const homeDir = options.homeDir ?? process.env.HOME ?? homedir();
    const runtimes = options.runtimes ?? RUNTIMES;
    const out = [];
    for (const rt of runtimes) {
        if (options.only && rt.id !== options.only)
            continue;
        const dir = expandHome(rt.skillsDir, homeDir);
        out.push({ agentId: rt.id, label: rt.id, dir, exists: existsSync(dir) });
        if (rt.profiles) {
            const profilesRoot = join(expandHome(rt.configDir, homeDir), 'profiles');
            if (existsSync(profilesRoot)) {
                for (const entry of readdirSync(profilesRoot)) {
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
