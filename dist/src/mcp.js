import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname } from 'node:path';
import { expandHome } from './detect.js';
import { getRuntime } from './ui.js';
function atomicWrite(targetPath, content, existed, backup) {
    mkdirSync(dirname(targetPath), { recursive: true });
    let backupPath = null;
    if (existed && backup) {
        backupPath = `${targetPath}.bak`;
        copyFileSync(targetPath, backupPath);
    }
    const tmpPath = `${targetPath}.tmp-${process.pid}`;
    writeFileSync(tmpPath, content, 'utf8');
    renameSync(tmpPath, targetPath);
    return backupPath;
}
function escapeTomlString(value) {
    return JSON.stringify(value);
}
function formatTomlKey(key) {
    return /^[A-Za-z0-9_-]+$/.test(key) ? key : JSON.stringify(key);
}
function isMatchingTomlSection(headerLine, mcpKey, serverName) {
    const trimmed = headerLine.trim();
    if (!trimmed.startsWith('[') || !trimmed.endsWith(']'))
        return false;
    const inner = trimmed.slice(1, -1).trim();
    const bare = `${mcpKey}.${serverName}`;
    const quoted = `${mcpKey}.${JSON.stringify(serverName)}`;
    return (inner === bare ||
        inner.startsWith(`${bare}.`) ||
        inner === quoted ||
        inner.startsWith(`${quoted}.`));
}
function stripTomlServerSection(text, mcpKey, serverName) {
    const lines = text.split(/\r?\n/);
    const out = [];
    let skipping = false;
    let removed = false;
    for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
            if (isMatchingTomlSection(trimmed, mcpKey, serverName)) {
                skipping = true;
                removed = true;
                continue;
            }
            skipping = false;
        }
        if (!skipping)
            out.push(line);
    }
    const cleaned = out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd();
    return { text: cleaned ? `${cleaned}\n` : '', removed };
}
function renderTomlServerSection(mcpKey, serverName, spec) {
    const sec = `${mcpKey}.${formatTomlKey(serverName)}`;
    const lines = [`[${sec}]`];
    if (spec.command)
        lines.push(`command = ${escapeTomlString(spec.command)}`);
    if (spec.args && spec.args.length > 0) {
        lines.push(`args = [${spec.args.map(escapeTomlString).join(', ')}]`);
    }
    if (spec.url)
        lines.push(`url = ${escapeTomlString(spec.url)}`);
    if (spec.env && Object.keys(spec.env).length > 0) {
        lines.push('');
        lines.push(`[${sec}.env]`);
        for (const [k, v] of Object.entries(spec.env)) {
            lines.push(`${formatTomlKey(k)} = ${escapeTomlString(v)}`);
        }
    }
    return `${lines.join('\n')}\n`;
}
function parseTomlStringValue(raw) {
    const trimmed = raw.trim();
    if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
        try {
            return JSON.parse(trimmed);
        }
        catch {
            return trimmed.slice(1, -1);
        }
    }
    if (trimmed.startsWith("'") && trimmed.endsWith("'")) {
        return trimmed.slice(1, -1);
    }
    return null;
}
function parseTomlMcpServers(text, mcpKey) {
    const servers = {};
    const prefix = `${mcpKey}.`;
    let currentServer = null;
    let inEnv = false;
    for (const rawLine of text.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#'))
            continue;
        if (line.startsWith('[') && line.endsWith(']')) {
            const inner = line.slice(1, -1).trim();
            if (inner.startsWith(prefix)) {
                const rest = inner.slice(prefix.length);
                const envMatch = rest.match(/^(.+)\.env$/);
                const rawName = (envMatch?.[1] ?? rest).trim();
                const name = parseTomlStringValue(rawName) ?? rawName;
                currentServer = name;
                inEnv = Boolean(envMatch);
                let entry = servers[name];
                if (!entry) {
                    entry = { command: '' };
                    servers[name] = entry;
                }
                if (inEnv && !entry.env)
                    entry.env = {};
            }
            else {
                currentServer = null;
                inEnv = false;
            }
            continue;
        }
        if (!currentServer)
            continue;
        const target = servers[currentServer];
        if (!target)
            continue;
        const eq = line.indexOf('=');
        if (eq === -1)
            continue;
        const key = line.slice(0, eq).trim().replace(/^["']|["']$/g, '');
        const val = line.slice(eq + 1).trim();
        if (inEnv) {
            const str = parseTomlStringValue(val);
            if (str !== null) {
                target.env = { ...(target.env ?? {}), [key]: str };
            }
        }
        else if (key === 'command') {
            const str = parseTomlStringValue(val);
            if (str !== null)
                target.command = str;
        }
        else if (key === 'url') {
            const str = parseTomlStringValue(val);
            if (str !== null)
                target.url = str;
        }
        else if (key === 'args' && val.startsWith('[') && val.endsWith(']')) {
            try {
                const parsed = JSON.parse(val);
                if (Array.isArray(parsed))
                    target.args = parsed.map(String);
            }
            catch {
                // Ignore non-JSON-compatible inline TOML arrays
            }
        }
    }
    return servers;
}
export function readMcpServers(agentId, homeDir = process.env.HOME ?? homedir()) {
    const rt = getRuntime(agentId);
    if (!rt)
        throw new Error(`Unknown agent runtime: ${agentId}`);
    const configPath = expandHome(rt.mcpConfig, homeDir);
    if (!existsSync(configPath))
        return {};
    const raw = readFileSync(configPath, 'utf8');
    if (rt.mcpFormat === 'toml') {
        return parseTomlMcpServers(raw, rt.mcpKey);
    }
    if (rt.mcpFormat !== 'json')
        return {};
    const trimmed = raw.trim();
    if (!trimmed)
        return {};
    const parsed = JSON.parse(trimmed);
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
    const existed = existsSync(configPath);
    if (rt.mcpFormat === 'toml') {
        const original = existed ? readFileSync(configPath, 'utf8') : '';
        const stripped = stripTomlServerSection(original, rt.mcpKey, serverName);
        const block = renderTomlServerSection(rt.mcpKey, serverName, spec);
        const nextContent = stripped.text ? `${stripped.text}\n${block}` : block;
        if (options.dryRun) {
            return { agentId: rt.id, serverName, configPath, backupPath: null, status: 'dry-run' };
        }
        const backupPath = atomicWrite(configPath, nextContent, existed, options.backup !== false);
        return {
            agentId: rt.id,
            serverName,
            configPath,
            backupPath,
            status: stripped.removed ? 'updated' : 'installed',
        };
    }
    if (rt.mcpFormat !== 'json') {
        return { agentId: rt.id, serverName, configPath, backupPath: null, status: 'unsupported-format' };
    }
    let root = {};
    if (existed) {
        const raw = readFileSync(configPath, 'utf8').trim();
        if (raw)
            root = JSON.parse(raw);
    }
    const currentMap = root[rt.mcpKey] && typeof root[rt.mcpKey] === 'object' && !Array.isArray(root[rt.mcpKey])
        ? { ...root[rt.mcpKey] }
        : {};
    const hadEntry = Object.prototype.hasOwnProperty.call(currentMap, serverName);
    currentMap[serverName] = spec;
    root[rt.mcpKey] = currentMap;
    if (options.dryRun) {
        return { agentId: rt.id, serverName, configPath, backupPath: null, status: 'dry-run' };
    }
    const backupPath = atomicWrite(configPath, `${JSON.stringify(root, null, 2)}\n`, existed, options.backup !== false);
    return {
        agentId: rt.id,
        serverName,
        configPath,
        backupPath,
        status: hadEntry ? 'updated' : 'installed',
    };
}
export function uninstallMcpServer(agentId, serverName, options = {}) {
    const rt = getRuntime(agentId);
    if (!rt)
        throw new Error(`Unknown agent runtime: ${agentId}`);
    const homeDir = options.homeDir ?? process.env.HOME ?? homedir();
    const configPath = expandHome(rt.mcpConfig, homeDir);
    if (!existsSync(configPath)) {
        return { agentId: rt.id, serverName, configPath, backupPath: null, status: 'not-found' };
    }
    if (rt.mcpFormat === 'toml') {
        const original = readFileSync(configPath, 'utf8');
        const stripped = stripTomlServerSection(original, rt.mcpKey, serverName);
        if (!stripped.removed) {
            return { agentId: rt.id, serverName, configPath, backupPath: null, status: 'not-found' };
        }
        if (options.dryRun) {
            return { agentId: rt.id, serverName, configPath, backupPath: null, status: 'dry-run' };
        }
        const backupPath = atomicWrite(configPath, stripped.text, true, options.backup !== false);
        return { agentId: rt.id, serverName, configPath, backupPath, status: 'removed' };
    }
    if (rt.mcpFormat !== 'json') {
        return { agentId: rt.id, serverName, configPath, backupPath: null, status: 'unsupported-format' };
    }
    const raw = readFileSync(configPath, 'utf8').trim();
    if (!raw) {
        return { agentId: rt.id, serverName, configPath, backupPath: null, status: 'not-found' };
    }
    const root = JSON.parse(raw);
    const map = root[rt.mcpKey];
    if (!map || typeof map !== 'object' || Array.isArray(map) || !Object.prototype.hasOwnProperty.call(map, serverName)) {
        return { agentId: rt.id, serverName, configPath, backupPath: null, status: 'not-found' };
    }
    if (options.dryRun) {
        return { agentId: rt.id, serverName, configPath, backupPath: null, status: 'dry-run' };
    }
    const nextMap = { ...map };
    delete nextMap[serverName];
    root[rt.mcpKey] = nextMap;
    const backupPath = atomicWrite(configPath, `${JSON.stringify(root, null, 2)}\n`, true, options.backup !== false);
    return { agentId: rt.id, serverName, configPath, backupPath, status: 'removed' };
}
