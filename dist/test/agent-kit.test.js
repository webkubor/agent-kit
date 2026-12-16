import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { BROWSERS, RUNTIMES, detectLocalAgents, detectLocalBrowsers, detectLocalEnvironment, getAgentBadgeDataUrl, getAgentBadgeSvg, getBrowser, getBrowserBadgeSvg, getRuntime, getSkillRoots, installMcpServer, installSkill, readMcpServers, readPreferredBrowser, resolveLocalBrowser, savePreferredBrowser, uninstallMcpServer, uninstallSkill, upsertMarkedBlock, } from '../src/index.js';
test('registry matches runtimes.json and resolves aliases', () => {
    const json = JSON.parse(readFileSync(new URL('../../registry/runtimes.json', import.meta.url), 'utf8'));
    assert.equal(json.runtimes.length, RUNTIMES.length);
    assert.equal(getRuntime('agy')?.id, 'antigravity');
    assert.equal(getRuntime('CLAUDE')?.id, 'claude');
});
test('ui generates offline SVG badge and data URL for known and unknown agents', () => {
    const svg = getAgentBadgeSvg('claude', 32);
    assert.match(svg, /^<svg[^>]*width="32"/);
    assert.match(svg, /#D97757/);
    const url = getAgentBadgeDataUrl('custom-bot');
    assert.ok(url.startsWith('data:image/svg+xml;utf8,'));
});
test('detectLocalAgents finds installed directories and PATH binaries', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'agent-kit-detect-'));
    try {
        const binDir = join(tmp, 'bin');
        const claudeDir = join(tmp, '.claude');
        mkdirSync(binDir, { recursive: true });
        mkdirSync(claudeDir, { recursive: true });
        const agyBin = join(binDir, 'agy');
        writeFileSync(agyBin, '#!/bin/sh\necho ok\n');
        chmodSync(agyBin, 0o755);
        const detected = detectLocalAgents({ homeDir: tmp, pathEnv: binDir });
        const claude = detected.find((a) => a.id === 'claude');
        const agy = detected.find((a) => a.id === 'antigravity');
        const cursor = detected.find((a) => a.id === 'cursor');
        assert.equal(claude?.installed, true);
        assert.equal(claude?.configExists, true);
        assert.equal(agy?.installed, true);
        assert.equal(agy?.cliFound, true);
        assert.equal(agy?.cliPath, agyBin);
        assert.equal(cursor?.installed, false);
    }
    finally {
        rmSync(tmp, { recursive: true, force: true });
    }
});
test('installMcpServer safely backs up and merges JSON without clobbering existing servers', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'agent-kit-mcp-'));
    try {
        const cursorDir = join(tmp, '.cursor');
        mkdirSync(cursorDir, { recursive: true });
        const mcpFile = join(cursorDir, 'mcp.json');
        writeFileSync(mcpFile, JSON.stringify({ theme: 'dark', mcpServers: { existing: { command: 'npx', args: ['foo'] } } }));
        const dry = installMcpServer('cursor', 'kyvault', { command: 'ky', args: ['mcp'] }, { homeDir: tmp, dryRun: true });
        assert.equal(dry.status, 'dry-run');
        assert.equal(existsSync(`${mcpFile}.bak`), false);
        const res = installMcpServer('cursor', 'kyvault', { command: 'ky', args: ['mcp'] }, { homeDir: tmp });
        assert.equal(res.status, 'installed');
        assert.equal(existsSync(`${mcpFile}.bak`), true);
        const parsed = JSON.parse(readFileSync(mcpFile, 'utf8'));
        assert.equal(parsed.theme, 'dark');
        assert.deepEqual(parsed.mcpServers.existing, { command: 'npx', args: ['foo'] });
        assert.deepEqual(readMcpServers('cursor', tmp).kyvault, { command: 'ky', args: ['mcp'] });
        const rmJson = uninstallMcpServer('cursor', 'kyvault', { homeDir: tmp });
        assert.equal(rmJson.status, 'removed');
        assert.equal(readMcpServers('cursor', tmp).kyvault, undefined);
        assert.deepEqual(readMcpServers('cursor', tmp).existing, { command: 'npx', args: ['foo'] });
        // Codex TOML MCP install, read, update, and uninstall preserving unrelated TOML sections
        const codexDir = join(tmp, '.codex');
        mkdirSync(codexDir, { recursive: true });
        const tomlPath = join(codexDir, 'config.toml');
        writeFileSync(tomlPath, 'model = "o3"\n\n[mcp_servers.other]\ncommand = "other-bin"\n');
        const tomlInstall = installMcpServer('codex', 'kyvault', { command: 'ky', args: ['mcp'], env: { KY_PROFILE: 'work' } }, { homeDir: tmp });
        assert.equal(tomlInstall.status, 'installed');
        assert.equal(existsSync(`${tomlPath}.bak`), true);
        const tomlServers = readMcpServers('codex', tmp);
        assert.equal(tomlServers.other?.command, 'other-bin');
        assert.deepEqual(tomlServers.kyvault, { command: 'ky', args: ['mcp'], env: { KY_PROFILE: 'work' } });
        const tomlUpdate = installMcpServer('codex', 'kyvault', { command: 'ky', args: ['mcp', '--v2'] }, { homeDir: tmp });
        assert.equal(tomlUpdate.status, 'updated');
        assert.deepEqual(readMcpServers('codex', tmp).kyvault, { command: 'ky', args: ['mcp', '--v2'] });
        const tomlRemove = uninstallMcpServer('codex', 'kyvault', { homeDir: tmp });
        assert.equal(tomlRemove.status, 'removed');
        const finalToml = readFileSync(tomlPath, 'utf8');
        assert.match(finalToml, /model = "o3"/);
        assert.match(finalToml, /\[mcp_servers\.other\]/);
        assert.doesNotMatch(finalToml, /kyvault/);
    }
    finally {
        rmSync(tmp, { recursive: true, force: true });
    }
});
test('installSkill / uninstallSkill and upsertMarkedBlock work idempotently', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'agent-kit-skill-write-'));
    try {
        mkdirSync(join(tmp, '.claude', 'skills', 'keep-me'), { recursive: true });
        writeFileSync(join(tmp, '.claude', 'skills', 'keep-me', 'SKILL.md'), 'keep');
        mkdirSync(join(tmp, '.hermes', 'profiles', 'ops'), { recursive: true });
        const installed = installSkill('demo-skill', '# Demo\nhello', {
            homeDir: tmp,
            agentIds: ['claude', 'hermes'],
        });
        assert.equal(installed.length, 3); // claude + hermes + hermes:ops
        assert.equal(installed.every((a) => a.status === 'installed'), true);
        const same = installSkill('demo-skill', '# Demo\nhello', {
            homeDir: tmp,
            agentIds: ['claude'],
        });
        assert.equal(same[0]?.status, 'unchanged');
        const removed = uninstallSkill('demo-skill', { homeDir: tmp, agentIds: ['claude'] });
        assert.equal(removed[0]?.status, 'removed');
        assert.equal(existsSync(join(tmp, '.claude', 'skills', 'keep-me', 'SKILL.md')), true);
        // Marked block: create -> unchanged -> dedupe unmarked duplicate -> stale detection
        const rulesFile = join(tmp, '.clauderules');
        const body = '# My Rule\nline 1\nline 2';
        assert.equal(upsertMarkedBlock(rulesFile, 'mytool', body).status, 'created');
        assert.equal(upsertMarkedBlock(rulesFile, 'mytool', body).status, 'unchanged');
        // Inject an unmarked exact duplicate + user custom text
        writeFileSync(rulesFile, `User note\n\n${body}\n\n${readFileSync(rulesFile, 'utf8')}`);
        const deduped = upsertMarkedBlock(rulesFile, 'mytool', body);
        assert.equal(deduped.status, 'deduped');
        assert.equal(deduped.dedupedCount, 1);
        const after = readFileSync(rulesFile, 'utf8');
        assert.match(after, /User note/);
        assert.equal(after.split('# My Rule').length - 1, 1);
        // Stale legacy copy sharing only first heading line is preserved and flagged
        writeFileSync(rulesFile, `# My Rule\nold deprecated text\n\n${after}`);
        const stale = upsertMarkedBlock(rulesFile, 'mytool', body);
        assert.equal(stale.hasStaleLegacyCopy, true);
    }
    finally {
        rmSync(tmp, { recursive: true, force: true });
    }
});
test('getSkillRoots expands ~ and discovers hermes profiles', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'agent-kit-skills-'));
    try {
        mkdirSync(join(tmp, '.hermes', 'profiles', 'work', 'skills'), { recursive: true });
        const roots = getSkillRoots({ homeDir: tmp, only: 'hermes' });
        assert.equal(roots.some((r) => r.label === 'hermes' && !r.exists), true);
        assert.equal(roots.some((r) => r.label === 'hermes:work' && r.exists), true);
    }
    finally {
        rmSync(tmp, { recursive: true, force: true });
    }
});
test('browser registry matches browsers.json and resolves aliases', () => {
    const json = JSON.parse(readFileSync(new URL('../../registry/browsers.json', import.meta.url), 'utf8'));
    assert.equal(json.browsers.length, BROWSERS.length);
    assert.equal(getBrowser('litebrowser')?.id, 'lite-browser');
    assert.equal(getBrowser('ego-browser')?.id, 'egolite');
    assert.equal(getBrowser('playwright')?.id, 'playwright-chromium');
    assert.match(getBrowserBadgeSvg('lite-browser', 24), /^<svg[^>]*width="24"/);
});
test('detectLocalBrowsers + resolveLocalBrowser handles 0, 1 (auto), multiple (choose/preferred/CI), and preferences', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'agent-kit-browsers-'));
    try {
        const emptyBin = join(tmp, 'empty-bin');
        mkdirSync(emptyBin, { recursive: true });
        // Use custom specs scoped inside tmp so host /Applications never leaks into the test.
        const scopedSpecs = [
            {
                id: 'lite-browser', name: 'Lite Browser', kind: 'agent-cli', color: '#0EA5E9',
                cli: 'lite-browser', cdpCapable: true, supportsHeadless: true, supportsProfile: true, priority: 100,
                darwinPaths: ['~/.local/bin/lite-browser'], linuxPaths: ['~/.local/bin/lite-browser'],
            },
            {
                id: 'egolite', name: 'Ego Lite', kind: 'agent-cli', color: '#8B5CF6',
                cli: 'egolite', cdpCapable: true, supportsHeadless: true, supportsProfile: true, priority: 95,
            },
            {
                id: 'adspower', name: 'AdsPower', kind: 'fingerprint', color: '#2563EB',
                cdpCapable: true, supportsHeadless: false, supportsProfile: true, priority: 75,
                darwinPaths: ['~/Apps/AdsPower.app'], linuxPaths: ['~/Apps/AdsPower.app'],
            },
            {
                id: 'playwright-chromium', name: 'Playwright Chromium', kind: 'headless-kernel', color: '#2EAD33',
                cdpCapable: true, supportsHeadless: true, supportsProfile: false, priority: 30, playwrightCache: true,
            },
        ];
        // 0 installed -> none
        const noneFound = detectLocalBrowsers({ homeDir: tmp, pathEnv: emptyBin, browsers: scopedSpecs });
        assert.equal(resolveLocalBrowser(noneFound).status, 'none');
        // 1 installed -> auto default (single-installed)
        const localBin = join(tmp, '.local', 'bin');
        mkdirSync(localBin, { recursive: true });
        const litePath = join(localBin, 'lite-browser');
        writeFileSync(litePath, '#!/bin/sh\necho ok\n');
        chmodSync(litePath, 0o755);
        const oneFound = detectLocalBrowsers({ homeDir: tmp, pathEnv: emptyBin, browsers: scopedSpecs });
        const singleDecision = resolveLocalBrowser(oneFound);
        assert.equal(singleDecision.status, 'auto');
        if (singleDecision.status === 'auto') {
            assert.equal(singleDecision.reason, 'single-installed');
            assert.equal(singleDecision.selected.id, 'lite-browser');
        }
        // Multiple installed -> interactive asks user to choose; non-interactive auto picks highest priority
        const egoPath = join(emptyBin, 'egolite');
        writeFileSync(egoPath, '#!/bin/sh\necho ok\n');
        chmodSync(egoPath, 0o755);
        mkdirSync(join(tmp, 'Apps', 'AdsPower.app'), { recursive: true });
        const multiFound = detectLocalBrowsers({ homeDir: tmp, pathEnv: emptyBin, browsers: scopedSpecs });
        const chooseDecision = resolveLocalBrowser(multiFound, { interactive: true });
        assert.equal(chooseDecision.status, 'choose');
        assert.equal(chooseDecision.candidates.length, 3);
        assert.equal(chooseDecision.recommended?.id, 'lite-browser');
        const ciDecision = resolveLocalBrowser(multiFound, { interactive: false, requireHeadless: true });
        assert.equal(ciDecision.status, 'auto');
        if (ciDecision.status === 'auto') {
            assert.equal(ciDecision.reason, 'non-interactive-default');
            assert.equal(ciDecision.selected.id, 'lite-browser');
            assert.equal(ciDecision.candidates.some((b) => b.id === 'adspower'), false);
        }
        // Persisting user preference resolves automatically in detectLocalEnvironment()
        savePreferredBrowser('ego-browser', { homeDir: tmp });
        assert.equal(readPreferredBrowser({ homeDir: tmp }), 'egolite');
        const env = detectLocalEnvironment({ homeDir: tmp, pathEnv: emptyBin, browsers: scopedSpecs });
        assert.equal(env.browserDecision.status, 'auto');
        if (env.browserDecision.status === 'auto') {
            assert.equal(env.browserDecision.reason, 'preferred');
            assert.equal(env.browserDecision.selected.id, 'egolite');
        }
    }
    finally {
        rmSync(tmp, { recursive: true, force: true });
    }
});
