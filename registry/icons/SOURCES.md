# Agent Icon Sources

`agent-kit` maintains offline SVGs under `registry/icons/` using three ordered upstream sources (`npm run sync:icons`):

1. **LobeHub Icons (`@lobehub/icons-static-svg`, MIT)** — primary source for AI models, coding agents, and IDEs (`claude`, `openai`, `gemini`, `cursor`, `deepseek`, `windsurf`, `cline`, etc.).
2. **Simple Icons (`simple-icons`, CC0)** — fallback for general developer platforms and brand marks (`anthropic`, `googlegemini`, `github`, etc.).
3. **Custom / Official Repo SVGs (`registry/icons/custom/*.svg`) + Runtime Monogram Fallback (`getAgentBadgeSvg`)** — for internal/niche agents (`magpie`, `dsh`, `hermes`, `opencode`) until upstream icons exist.
