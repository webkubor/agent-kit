# @webkubor/agent-kit

跨应用共用的本地 AI Agent 基础设施包：统一运行时清单、本地探测、离线 SVG 图标与兜底徽标、MCP 配置安全合并写入、Skill 根目录解析。**零运行时依赖**，支持 Node.js、浏览器/Tauri WebView，以及 Rust / Go / Python 直接消费 `registry/` 真源。

## 安装

```bash
npm install github:webkubor/agent-kit
```

---

## 用法

### 1. 探测本机已安装的 AI Agent（Node）

```ts
import { detectLocalAgents } from '@webkubor/agent-kit/detect';

const agents = detectLocalAgents();
for (const agent of agents) {
  console.log(agent.id, agent.installed, agent.cliPath, agent.lastActiveAt);
}
```

返回字段包含：`id`、`name`、`cli`、`color`、`icon`、`installed`、`cliFound`、`cliPath`、`configExists`、`skillsExists`、`mcpExists`、`lastActiveAt`。

---

### 2. 一键将 MCP Server 写入各 Agent 配置（Node）

自动读取现有 JSON 配置、生成 `.bak` 备份、幂等合并目标键（如 `mcpServers` / `mcp`）并原子写入，不覆盖已有服务：

```ts
import { installMcpServer, readMcpServers } from '@webkubor/agent-kit/mcp';

// 预览不落盘
const preview = installMcpServer('cursor', 'kyvault', {
  command: 'ky',
  args: ['mcp'],
}, { dryRun: true });

// 正式写入（自动备份为 mcp.json.bak）
const res = installMcpServer('cursor', 'kyvault', {
  command: 'ky',
  args: ['mcp'],
});

// 读取当前已配置的 MCP Server
const servers = readMcpServers('cursor');
```

> 支持 `claude`、`antigravity`、`cursor`、`opencode`、`gemini`、`dsh`、`magpie`、`hermes`（JSON 格式）；TOML 格式（如 `codex`）会安全返回 `status: 'unsupported-format'`。

---

### 3. 解析各 Agent 的 Skill 根目录（Node）

```ts
import { getSkillRoots } from '@webkubor/agent-kit/skills';

const roots = getSkillRoots(); // 展开 ~，并自动发现 ~/.hermes/profiles/*/skills
```

---

### 4. 前端 / Tauri UI 图标与运行时元数据（纯浏览器安全 ESM）

`@webkubor/agent-kit/ui` 不依赖任何 `node:*` 模块，可直接用于浏览器、Vite、Tauri WebView：

```js
import { RUNTIMES, getRuntime, getAgentBadgeSvg, getAgentBadgeDataUrl } from '@webkubor/agent-kit/ui';

const claude = getRuntime('claude'); // 也支持通过 CLI 别名查找，如 getRuntime('agy')
const svg = getAgentBadgeSvg('claude', 28); // 离线 SVG 徽标（未知 Agent 自动兜底）
const imgSrc = getAgentBadgeDataUrl('custom-agent', 24);
```

---

### 5. Rust / Go / Python 复用真源

非 JS 项目无需重写清单，直接嵌入或读取仓库内的静态真源：
- 运行时元数据：`registry/runtimes.json`
- 离线图标：`registry/icons/*.svg`

---

## 图标源头与同步

图标通过 3 级上游源维护（详情见 [registry/icons/SOURCES.md](registry/icons/SOURCES.md)）：
1. **LobeHub Icons**（`@lobehub/icons-static-svg`，MIT）
2. **Simple Icons**（`simple-icons`，CC0）
3. **本地 `registry/icons/custom/*.svg`** + 运行时 `getAgentBadgeSvg()` 兜底

```bash
npm run sync:icons   # 同步最新上游 SVG
npm test             # 编译并运行单测
```
