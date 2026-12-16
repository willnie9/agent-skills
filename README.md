# Agent Skill Pipeline

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Skills](https://img.shields.io/badge/Skills-9-blue.svg)](#skill-catalog)
[![CI](https://github.com/willnie9/agent-skills/actions/workflows/ci.yml/badge.svg)](https://github.com/willnie9/agent-skills/actions/workflows/ci.yml)
[![Stack](https://img.shields.io/badge/Stack-React%20%7C%20Tailwind%20%7C%20shadcn%2Fui%20%7C%20Figma%20%7C%20OpenAPI%20%7C%20Jira-blue.svg)](#two-layer-architecture)

**English** | [简体中文](./README.zh-CN.md)

> **Looking for Vue 3 + Element Plus + MasterGo + YApi + Aliyun Yunxiao?**  
> Switch to the [`stack/vue3-mastergo-yunxiao`](https://github.com/willnie9/agent-skills/tree/stack/vue3-mastergo-yunxiao) branch.

**A production-oriented AI Skill orchestration framework for frontend engineering — built around JSON Schema contracts, Harness Hook enforcement, and Stage Gates rather than fragile prompt-only rules.**

---

## Why This Exists

AI coding assistants are good at editing single files, but multi-step workflows (design-to-module, API integration, E2E verification, bug triage) fail as context grows: steps get skipped, outputs drift, and validation is forgotten.

This repository moves critical constraints out of prompts and into a **deterministic harness layer**:

- **JSON Schema Contracts (`_shared/schemas/`)**: Every stage emits a machine-validated report (`stage-validator.mjs`).
- **Stage Gates (`_shared/lib/stage-gate.mjs`)**: Downstream stages are blocked with explicit exit codes if upstream reports fail or required artifacts are missing.
- **Harness Hooks (`hooks/`)**: Pre/PostToolUse scripts block hallucinated actions (e.g., writing E2E specs before reading source code or skipping rough-to-refined design extraction).
- **Two Parallel Pipelines**: Feature/module delivery (`figma-to-code` → `openapi-to-code` → `frontend-page-design` → `auto-ui-explorer`) and enterprise bug fixing (`jira-bug-fix`) run independently or compose cleanly.

---

## Quick Local Demo (Zero External Dependencies)

You do **not** need Figma, OpenAPI, or Jira credentials to try the harness locally. Requires **Node.js >= 20**:

```bash
git clone https://github.com/willnie9/agent-skills.git
cd agent-skills
npm run demo
npm test
```

`npm run demo` runs an isolated simulation in a temp directory that:
1. Validates all example stage reports (`examples/stage-{a,b,c,d}-report.json`) against `_shared/schemas/stage-report.schema.json`.
2. Runs `stage-gate.mjs` to verify `pass` with artifacts (`exit 0`) and `fail` blocking (`exit 2`).
3. Runs `hooks/enforce-source-read.mjs` to show a blocked write (`exit 2`) before reading source code and a passing write (`exit 0`) once the anchor flag is present.

---

## Two-Layer Architecture

- **Architecture Layer (Stack-Agnostic)**: JSON Schema contracts, `SKILL.md` decision trees, Step 0 discovery, Harness Hooks, and Stage Gates.
- **Adapter Layer (Swappable)**:
  - **`master` (Default)**: `Figma + OpenAPI + React / TypeScript / Tailwind CSS / shadcn/ui + Jira + Playwright`
  - **[`stack/vue3-mastergo-yunxiao`](https://github.com/willnie9/agent-skills/tree/stack/vue3-mastergo-yunxiao)**: `MasterGo + YApi + Vue 3 / Element Plus + Aliyun Yunxiao + Playwright`

---

## Skill Catalog

> **Adapter Status**: The core harness (`_shared/`, `hooks/`, `module-flow`, `examples/`, `tests/`, `demo/`) is verified by `npm test` and `npm run demo`. The `figma-to-code` and `openapi-to-code` adapter `scripts/` are reference templates migrated from [`stack/vue3-mastergo-yunxiao`](https://github.com/willnie9/agent-skills/tree/stack/vue3-mastergo-yunxiao) (marked **WIP / Reference** until wired to your Figma/OpenAPI MCP or REST endpoints).

| Skill | Track | Status | Purpose |
| --- | --- | --- | --- |
| `module-flow` | Feature Delivery | Ready | Orchestrates Stage A → B → C → A.recall → D |
| `figma-to-code` | Design Input (Stage A) | WIP / Reference | Extracts Figma node trees, tokens, and assets via Figma MCP / REST API |
| `openapi-to-code` | API Input (Stage B) | WIP / Reference | Generates TypeScript types, API clients, and mocks from OpenAPI 3.x |
| `frontend-page-design` | UI Implementation (Stage C) | Reference | Scaffolds React + Tailwind CSS + shadcn/ui pages and routes |
| `figma-subdsl-package` | Pre-stage | WIP / Reference | Packages Figma child node trees and screenshots |
| `backend-gap-mock-plan` | Pre-stage | Ready | Analyzes backend API gaps and writes mock-first plans |
| `jira-bug-fix` | Bug Fix (Track B) | Reference | Fetches Jira tickets, locates root cause, applies minimal fix |
| `playwright-skill` | Browser Base | Ready | Drives MCP browser actions, screenshots, and smoke checks |
| `auto-ui-explorer` | E2E Verification (Stage D) | Ready | Module-level UI exploration and regression checks |

---

## Docs & References

- [简体中文文档](./README.zh-CN.md)
- [Workflow Architecture](./docs/WORKFLOW.md)
- [Design Decisions](./docs/DESIGN-DECISIONS.md)
- [Hooks Overview](./hooks/README.md)
- [Example Reports](./examples/README.md)
- [Contributing](./CONTRIBUTING.md)
