import type { AgentRuntime, BrowserSpec } from './types.js';

export const RUNTIMES: readonly AgentRuntime[] = [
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
    style: { surfaceBg: '#2B1B16', accentFg: '#F4B393', glyph: '✺', borderChar: '┃', tag: 'Anthropic · Warm Terracotta' },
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
    style: { surfaceBg: '#102721', accentFg: '#6EE7B7', glyph: '◈', borderChar: '▎', tag: 'OpenAI · Emerald Terminal' },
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
    style: { surfaceBg: '#121F36', accentFg: '#93C5FD', glyph: '✦', borderChar: '▍', tag: 'DeepMind · Orbital Blue' },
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
    style: { surfaceBg: '#1E1E24', accentFg: '#A1A1AA', glyph: '⌘', borderChar: '▌', tag: 'Cursor · Monolith Slate' },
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
    style: { surfaceBg: '#13232C', accentFg: '#BAE6FD', glyph: '▸', borderChar: '▎', tag: 'OpenCode · Crisp Cyan TTY' },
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
    style: { surfaceBg: '#122138', accentFg: '#7DD3FC', glyph: '✧', borderChar: '┃', tag: 'Google · Prism Sapphire' },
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
    style: { surfaceBg: '#151C3A', accentFg: '#A5B4FC', glyph: '⬡', borderChar: '▍', tag: 'DeepSeek · Cobalt Hex' },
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
    style: { surfaceBg: '#211738', accentFg: '#C4B5FD', glyph: '◉', borderChar: '┃', tag: 'Magpie · Violet Library' },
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
    style: { surfaceBg: '#2C200E', accentFg: '#FCD34D', glyph: '❖', borderChar: '▌', tag: 'Hermes · Amber Multi-Profile' },
  },
];

export function getRuntime(id: string): AgentRuntime | undefined {
  const norm = id.trim().toLowerCase();
  return RUNTIMES.find((rt) => rt.id === norm || rt.cli === norm);
}

export function getAgentColor(id: string): string {
  return getRuntime(id)?.color ?? '#64748B';
}

function escapeXml(text: string): string {
  return text.replace(/[<>&"']/g, (ch) =>
    ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '&' ? '&amp;' : ch === '"' ? '&quot;' : '&#39;'
  );
}

/** Generate a crisp offline SVG monogram badge for any agent (guaranteed fallback). */
export function getAgentBadgeSvg(id: string, size = 24): string {
  const rt = getRuntime(id);
  const color = rt?.color ?? '#64748B';
  const label = (rt?.name ?? id).trim().slice(0, 2).toUpperCase() || 'AI';
  const r = Math.max(4, Math.round(size * 0.25));
  const fs = Math.max(9, Math.round(size * 0.42));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${escapeXml(rt?.name ?? id)}"><rect width="${size}" height="${size}" rx="${r}" fill="${escapeXml(color)}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#FFFFFF" font-family="system-ui,-apple-system,sans-serif" font-size="${fs}" font-weight="700">${escapeXml(label)}</text></svg>`;
}

export function getAgentBadgeDataUrl(id: string, size = 24): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(getAgentBadgeSvg(id, size))}`;
}

export const BROWSERS: readonly BrowserSpec[] = [
  {
    id: 'lite-browser',
    name: 'Lite Browser',
    kind: 'agent-cli',
    color: '#0EA5E9',
    cli: 'lite-browser',
    aliases: ['litebrowser'],
    cdpCapable: true,
    supportsHeadless: true,
    supportsProfile: true,
    priority: 100,
    darwinPaths: ['~/.local/bin/lite-browser'],
    linuxPaths: ['~/.local/bin/lite-browser'],
    win32Paths: ['~/.local/bin/lite-browser.exe'],
  },
  {
    id: 'egolite',
    name: 'Ego Lite',
    kind: 'agent-cli',
    color: '#8B5CF6',
    cli: 'egolite',
    aliases: ['ego-lite', 'ego-browser'],
    cdpCapable: true,
    supportsHeadless: true,
    supportsProfile: true,
    priority: 95,
    darwinPaths: ['~/.local/bin/egolite', '/Applications/Ego Lite.app'],
    linuxPaths: ['~/.local/bin/egolite'],
    win32Paths: ['~/.local/bin/egolite.exe'],
  },
  {
    id: 'camoufox',
    name: 'Camoufox',
    kind: 'fingerprint',
    color: '#F97316',
    cli: 'camoufox',
    aliases: [],
    cdpCapable: false,
    supportsHeadless: true,
    supportsProfile: true,
    priority: 80,
    darwinPaths: ['~/Library/Caches/camoufox/Camoufox.app/Contents/MacOS/camoufox'],
    linuxPaths: ['~/.cache/camoufox/camoufox-bin'],
    win32Paths: ['~/AppData/Local/camoufox/camoufox/Cache/camoufox.exe'],
  },
  {
    id: 'adspower',
    name: 'AdsPower',
    kind: 'fingerprint',
    color: '#2563EB',
    aliases: ['adspower-global'],
    cdpCapable: true,
    supportsHeadless: false,
    supportsProfile: true,
    priority: 75,
    darwinPaths: ['/Applications/AdsPower Global.app', '/Applications/AdsPower.app'],
    linuxPaths: ['/opt/AdsPower Global/adspower_global'],
    win32Paths: ['C:\\Program Files\\AdsPower Global\\AdsPower Global.exe'],
  },
  {
    id: 'bitbrowser',
    name: 'BitBrowser',
    kind: 'fingerprint',
    color: '#14B8A6',
    aliases: ['bit-browser'],
    cdpCapable: true,
    supportsHeadless: false,
    supportsProfile: true,
    priority: 74,
    darwinPaths: ['/Applications/BitBrowser.app'],
    linuxPaths: ['/opt/BitBrowser/bitbrowser'],
    win32Paths: ['C:\\Program Files\\BitBrowser\\BitBrowser.exe'],
  },
  {
    id: 'hubstudio',
    name: 'HubStudio',
    kind: 'fingerprint',
    color: '#6366F1',
    aliases: [],
    cdpCapable: true,
    supportsHeadless: false,
    supportsProfile: true,
    priority: 73,
    darwinPaths: ['/Applications/HubStudio.app'],
    linuxPaths: ['/opt/HubStudio/hubstudio'],
    win32Paths: ['C:\\Program Files\\HubStudio\\HubStudio.exe'],
  },
  {
    id: 'morelogin',
    name: 'MoreLogin',
    kind: 'fingerprint',
    color: '#EC4899',
    aliases: [],
    cdpCapable: true,
    supportsHeadless: false,
    supportsProfile: true,
    priority: 72,
    darwinPaths: ['/Applications/MoreLogin.app'],
    linuxPaths: ['/opt/MoreLogin/morelogin'],
    win32Paths: ['C:\\Program Files\\MoreLogin\\MoreLogin.exe'],
  },
  {
    id: 'chrome',
    name: 'Google Chrome',
    kind: 'system-browser',
    color: '#4285F4',
    cli: 'google-chrome',
    aliases: ['google-chrome', 'google-chrome-stable'],
    cdpCapable: true,
    supportsHeadless: true,
    supportsProfile: true,
    priority: 60,
    darwinPaths: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'],
    linuxPaths: ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable'],
    win32Paths: [
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    ],
  },
  {
    id: 'chromium',
    name: 'Chromium',
    kind: 'system-browser',
    color: '#3B82F6',
    cli: 'chromium',
    aliases: ['chromium-browser'],
    cdpCapable: true,
    supportsHeadless: true,
    supportsProfile: true,
    priority: 55,
    darwinPaths: ['/Applications/Chromium.app/Contents/MacOS/Chromium'],
    linuxPaths: ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium'],
    win32Paths: ['C:\\Program Files\\Chromium\\Application\\chrome.exe'],
  },
  {
    id: 'edge',
    name: 'Microsoft Edge',
    kind: 'system-browser',
    color: '#0284C7',
    cli: 'microsoft-edge',
    aliases: ['msedge'],
    cdpCapable: true,
    supportsHeadless: true,
    supportsProfile: true,
    priority: 50,
    darwinPaths: ['/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'],
    linuxPaths: ['/usr/bin/microsoft-edge', '/usr/bin/microsoft-edge-stable'],
    win32Paths: [
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    ],
  },
  {
    id: 'brave',
    name: 'Brave Browser',
    kind: 'system-browser',
    color: '#FB542B',
    cli: 'brave-browser',
    aliases: ['brave'],
    cdpCapable: true,
    supportsHeadless: true,
    supportsProfile: true,
    priority: 45,
    darwinPaths: ['/Applications/Brave Browser.app/Contents/MacOS/Brave Browser'],
    linuxPaths: ['/usr/bin/brave-browser'],
    win32Paths: ['C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe'],
  },
  {
    id: 'playwright-chromium',
    name: 'Playwright Chromium',
    kind: 'headless-kernel',
    color: '#2EAD33',
    aliases: ['playwright'],
    cdpCapable: true,
    supportsHeadless: true,
    supportsProfile: false,
    priority: 30,
    playwrightCache: true,
  },
];

export function getBrowser(id: string): BrowserSpec | undefined {
  const norm = id.trim().toLowerCase();
  return BROWSERS.find(
    (b) => b.id === norm || b.cli === norm || (b.aliases ?? []).some((a) => a.toLowerCase() === norm)
  );
}

export function getBrowserBadgeSvg(id: string, size = 24): string {
  const b = getBrowser(id);
  const color = b?.color ?? '#64748B';
  const label = (b?.name ?? id).trim().slice(0, 2).toUpperCase() || 'BR';
  const r = Math.max(4, Math.round(size * 0.25));
  const fs = Math.max(9, Math.round(size * 0.42));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${escapeXml(b?.name ?? id)}"><rect width="${size}" height="${size}" rx="${r}" fill="${escapeXml(color)}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#FFFFFF" font-family="system-ui,-apple-system,sans-serif" font-size="${fs}" font-weight="700">${escapeXml(label)}</text></svg>`;
}
