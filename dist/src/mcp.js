import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname } from 'node:path';
import { expandHome } from './detect.js';
import { getRuntime } from './ui.js';
export function readMcpServers(agentId, homeDir = process.env.HOME ?? homedir()) {
    const rt = getRuntime(agentId);
    if (!rt)
        throw new Error(`Unknown agent runtime: ${agentId}`);
    const configPath = expandHome(rt.mcpConfig, homeDir);
    if (!existsSync(configPath) || rt.mcpFormat !== 'json')
        return {};
    const parsed = JSON.parse(readFileSync(configPath, 'utf8'));
    const map = parsed[rt.mcpKey];
    if (!map || typeof map !== 'object' || Array.isArray(map))
        return {};
    return map;
}
export function installMcpServer(agentId, serverName, spec, options = {}) {
    const rt = getRuntime(agentId);
    if (!rt)
        throw new Error(`Unknown agent runtime: ${agentId}`);
    const homeDir = options.homeDir ?? process.env.HOME ?? homedir();
    const configPath = expandHome(rt.mcpConfig, homeDir);
    if (rt.mcpFormat !== 'json') {
        return { agentId: rt.id, serverName, configPath, backupPath: null, status: 'unsupported-format' };
    }
    let root = {};
    const existed = existsSync(configPath);
    if (existed) {
        const raw = readFileSync(configPath, 'utf8').trim();
        if (raw)
            root = JSON.parse(raw);
    }
    const currentMap = root[rt.mcpKey] && typeof root[rt.mcpKey] === 'object' && !Array.isArray(root[rt.mcpKey])
        ? ({ ...root[rt.mcpKey] })
        : {};
    const hadEntry = Object.prototype.hasOwnProperty.call(currentMap, serverName);
    currentMap[serverName] = spec;
    root[rt.mcpKey] = currentMap;
    if (options.dryRun) {
        return { agentId: rt.id, serverName, configPath, backupPath: null, status: 'dry-run' };
    }
    mkdirSync(dirname(configPath), { recursive: true });
    let backupPath = null;
    if (existed && options.backup !== false) {
        backupPath = `${configPath}.bak`;
        copyFileSync(configPath, backupPath);
    }
    const tmpPath = `${configPath}.tmp-${process.pid}`;
    writeFileSync(tmpPath, `${JSON.stringify(root, null, 2)}\n`, 'utf8');
    renameSync(tmpPath, configPath);
    return {
        agentId: rt.id,
        serverName,
        configPath,
        backupPath,
        status: hadEntry ? 'updated' : 'installed',
    };
}
