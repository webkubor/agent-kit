import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { RUNTIMES, detectLocalAgents, getAgentBadgeDataUrl, getAgentBadgeSvg, getRuntime, getSkillRoots, installMcpServer, readMcpServers, } from '../src/index.js';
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
        const tomlRes = installMcpServer('codex', 'kyvault', { command: 'ky' }, { homeDir: tmp });
        assert.equal(tomlRes.status, 'unsupported-format');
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
