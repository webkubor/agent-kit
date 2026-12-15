# agent-kit

Cross-app local AI agent registry, detector, offline icons, MCP config merger, and skill root resolver. Zero runtime dependencies.

## Structure

- `registry/runtimes.json`: Language-agnostic single source of truth for local AI agents (Claude Code, Codex, Antigravity, Cursor, OpenCode, Gemini CLI, DeepSeek Harness, Magpie, Hermes).
- `registry/icons/*.svg`: Offline SVG icons for desktop and web UIs.
- `@webkubor/agent-kit/ui`: Browser/Tauri-safe ESM helpers (`RUNTIMES`, `getRuntime`, `getAgentBadgeSvg`, `getAgentBadgeDataUrl`).
- `@webkubor/agent-kit/detect`: `detectLocalAgents()` (PATH binary + config/skills/MCP existence + activity timestamp).
- `@webkubor/agent-kit/mcp`: `installMcpServer()`, `readMcpServers()` (atomic JSON merge with `.bak` backup & `dryRun`).
- `@webkubor/agent-kit/skills`: `getSkillRoots()` (expands `~` and Hermes profile skill directories).

## Usage

```bash
npm install
npm test
```
