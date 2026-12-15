export const RUNTIMES = [
    {
        id: 'claude',
        name: 'Claude Code',
        cli: 'claude',
        color: '#D97757',
        icon: 'claude.svg',
        configDir: '~/.claude',
        skillsDir: '~/.claude/skills',
        mcpConfig: '~/.claude.json',
        mcpKey: 'mcpServers',
        mcpFormat: 'json',
        sessionDir: '~/.claude/projects',
    },
    {
        id: 'codex',
        name: 'Codex CLI',
        cli: 'codex',
        color: '#10A37F',
        icon: 'openai.svg',
        configDir: '~/.codex',
        skillsDir: '~/.codex/skills',
        mcpConfig: '~/.codex/config.toml',
        mcpKey: 'mcp_servers',
        mcpFormat: 'toml',
        sessionDir: '~/.codex/sessions',
    },
    {
        id: 'antigravity',
        name: 'Antigravity',
        cli: 'agy',
        color: '#4285F4',
        icon: 'antigravity.svg',
        configDir: '~/.gemini/antigravity',
        skillsDir: '~/.gemini/antigravity/skills',
        mcpConfig: '~/.gemini/antigravity/mcp_config.json',
        mcpKey: 'mcpServers',
        mcpFormat: 'json',
        sessionDir: '~/.gemini/antigravity/brain',
    },
    {
        id: 'cursor',
        name: 'Cursor',
        cli: 'cursor',
        color: '#18181B',
        icon: 'cursor.svg',
        configDir: '~/.cursor',
        skillsDir: '~/.cursor/skills',
        mcpConfig: '~/.cursor/mcp.json',
        mcpKey: 'mcpServers',
        mcpFormat: 'json',
    },
    {
        id: 'opencode',
        name: 'OpenCode',
        cli: 'opencode',
        color: '#27272A',
        icon: 'opencode.svg',
        configDir: '~/.config/opencode',
        skillsDir: '~/.config/opencode/skills',
        mcpConfig: '~/.config/opencode/opencode.json',
        mcpKey: 'mcp',
        mcpFormat: 'json',
    },
    {
        id: 'gemini',
        name: 'Gemini CLI',
        cli: 'gemini',
        color: '#1A73E8',
        icon: 'googlegemini.svg',
        configDir: '~/.gemini',
        skillsDir: '~/.gemini/config/skills',
        mcpConfig: '~/.gemini/settings.json',
        mcpKey: 'mcpServers',
        mcpFormat: 'json',
    },
    {
        id: 'dsh',
        name: 'DeepSeek Harness',
        cli: 'dsh',
        color: '#4D6BFE',
        icon: 'deepseek.svg',
        configDir: '~/.dsh',
        skillsDir: '~/.dsh/skills',
        mcpConfig: '~/.dsh/mcp.json',
        mcpKey: 'mcpServers',
        mcpFormat: 'json',
    },
    {
        id: 'magpie',
        name: 'Magpie',
        cli: 'magpie',
        color: '#7C3AED',
        icon: 'magpie.svg',
        configDir: '~/.config/magpie',
        skillsDir: '~/.config/magpie/library/skills',
        mcpConfig: '~/.config/magpie/mcp.json',
        mcpKey: 'mcpServers',
        mcpFormat: 'json',
    },
    {
        id: 'hermes',
        name: 'Hermes',
        cli: 'hermes',
        color: '#F59E0B',
        icon: 'hermes.svg',
        configDir: '~/.hermes',
        skillsDir: '~/.hermes/skills',
        mcpConfig: '~/.hermes/mcp.json',
        mcpKey: 'mcpServers',
        mcpFormat: 'json',
        profiles: true,
    },
];
export function getRuntime(id) {
    const norm = id.trim().toLowerCase();
    return RUNTIMES.find((rt) => rt.id === norm || rt.cli === norm);
}
export function getAgentColor(id) {
    return getRuntime(id)?.color ?? '#64748B';
}
function escapeXml(text) {
    return text.replace(/[<>&"']/g, (ch) => ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '&' ? '&amp;' : ch === '"' ? '&quot;' : '&#39;');
}
/** Generate a crisp offline SVG monogram badge for any agent (guaranteed fallback). */
export function getAgentBadgeSvg(id, size = 24) {
    const rt = getRuntime(id);
    const color = rt?.color ?? '#64748B';
    const label = (rt?.name ?? id).trim().slice(0, 2).toUpperCase() || 'AI';
    const r = Math.max(4, Math.round(size * 0.25));
    const fs = Math.max(9, Math.round(size * 0.42));
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${escapeXml(rt?.name ?? id)}"><rect width="${size}" height="${size}" rx="${r}" fill="${escapeXml(color)}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#FFFFFF" font-family="system-ui,-apple-system,sans-serif" font-size="${fs}" font-weight="700">${escapeXml(label)}</text></svg>`;
}
export function getAgentBadgeDataUrl(id, size = 24) {
    return `data:image/svg+xml;utf8,${encodeURIComponent(getAgentBadgeSvg(id, size))}`;
}
