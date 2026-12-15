#!/usr/bin/env node
import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const ICONS_DIR = join(ROOT, 'registry', 'icons');
const CUSTOM_DIR = join(ICONS_DIR, 'custom');

// Priority: 1) LobeHub AI Icons (MIT) -> 2) Simple Icons (CC0) -> 3) Local custom/ -> runtime monogram badge
const UPSTREAM_MAP = [
  { file: 'claude.svg', sources: ['https://cdn.jsdelivr.net/npm/@lobehub/icons-static-svg@latest/icons/claude-color.svg', 'https://cdn.jsdelivr.net/npm/simple-icons@latest/icons/claude.svg'] },
  { file: 'openai.svg', sources: ['https://cdn.jsdelivr.net/npm/@lobehub/icons-static-svg@latest/icons/openai.svg', 'https://cdn.jsdelivr.net/npm/simple-icons@latest/icons/openai.svg'] },
  { file: 'googlegemini.svg', sources: ['https://cdn.jsdelivr.net/npm/@lobehub/icons-static-svg@latest/icons/gemini-color.svg', 'https://cdn.jsdelivr.net/npm/simple-icons@latest/icons/googlegemini.svg'] },
  { file: 'anthropic.svg', sources: ['https://cdn.jsdelivr.net/npm/@lobehub/icons-static-svg@latest/icons/anthropic.svg', 'https://cdn.jsdelivr.net/npm/simple-icons@latest/icons/anthropic.svg'] },
  { file: 'cursor.svg', sources: ['https://cdn.jsdelivr.net/npm/@lobehub/icons-static-svg@latest/icons/cursor.svg'] },
  { file: 'deepseek.svg', sources: ['https://cdn.jsdelivr.net/npm/@lobehub/icons-static-svg@latest/icons/deepseek-color.svg'] },
];

async function fetchSvg(url) {
  const res = await fetch(url);
  if (!res.ok) return null;
  const text = await res.text();
  return text.includes('<svg') ? text : null;
}

mkdirSync(ICONS_DIR, { recursive: true });
mkdirSync(CUSTOM_DIR, { recursive: true });

for (const item of UPSTREAM_MAP) {
  let saved = false;
  for (const url of item.sources) {
    const svg = await fetchSvg(url);
    if (svg) {
      writeFileSync(join(ICONS_DIR, item.file), svg, 'utf8');
      console.log(`synced ${item.file} <- ${url}`);
      saved = true;
      break;
    }
  }
  if (!saved) console.warn(`warn: failed to sync ${item.file}`);
}

for (const file of readdirSync(CUSTOM_DIR)) {
  if (file.endsWith('.svg')) {
    copyFileSync(join(CUSTOM_DIR, file), join(ICONS_DIR, file));
    console.log(`copied custom/${file}`);
  }
}
