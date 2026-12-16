# @webkubor/agent-kit

跨应用共用的本地 AI Agent 与自动化浏览器基础设施包：统一运行时与浏览器清单、本地联合探测、单/多浏览器选择策略、离线 SVG 图标与兜底徽标、MCP 配置安全合并写入、Skill 根目录解析。**零运行时依赖**，支持 Node.js、浏览器/Tauri WebView，以及 Rust / Go / Python 直接消费 `registry/` 真源。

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

### 1.5 一站式联合探测 AI Agent + 自动化浏览器 / 指纹浏览器（Node）

与探测 Agent 同构：自动扫描本机已安装的 `lite-browser`、`egolite`、指纹浏览器（`Camoufox` / `AdsPower` / `BitBrowser` / `HubStudio` / `MoreLogin`）、系统浏览器（`Chrome` / `Chromium` / `Edge` / `Brave`）与 `Playwright Chromium`，并按「扫到 1 个默认选中、扫到多个返回候选让用户选、选中后持久化偏好」统一决策：

```ts
import {
  detectLocalEnvironment,
  savePreferredBrowser,
} from '@webkubor/agent-kit/detect';

const { agents, browsers, browserDecision } = detectLocalEnvironment({
  browserSelection: { requireCdp: true, interactive: true },
});

if (browserDecision.status === 'auto') {
  console.log('自动选用浏览器:', browserDecision.selected.name, browserDecision.selected.path);
} else if (browserDecision.status === 'choose') {
  console.log('检测到多个浏览器，请用户选择:', browserDecision.candidates.map((b) => b.name));
  // 用户选择后记住偏好，下次自动命中：
  savePreferredBrowser(browserDecision.recommended.id);
}
```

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

> 支持全部 9 个运行时：JSON 格式（`claude`、`antigravity`、`cursor`、`opencode`、`gemini`、`dsh`、`magpie`、`hermes`）与 **Codex TOML 格式**（`~/.codex/config.toml` 的 `[mcp_servers.<name>]` 及 `[mcp_servers.<name>.env]`），同步提供 `uninstallMcpServer()` 安全卸载。

---

### 3. Skill 根目录解析、自动写入与规则标记块（Node）

```ts
import { getSkillRoots, installSkill, uninstallSkill, upsertMarkedBlock } from '@webkubor/agent-kit/skills';

const roots = getSkillRoots(); // 展开 ~，并自动发现 ~/.hermes/profiles/*/skills
installSkill('my-tool', skillMarkdown, { onlyInstalled: true }); // 幂等原子写入所有已装 Agent（含 Hermes profiles）
upsertMarkedBlock('~/.clauderules', 'my-tool', ruleMarkdown);   // <!-- my-tool:begin/end --> 标记块更新 + 旧副本去重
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
- 自动化浏览器清单：`registry/browsers.json`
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
