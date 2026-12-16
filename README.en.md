# Agent Skill Pipeline

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Skills](https://img.shields.io/badge/Skills-9-blue.svg)](#skill-catalog)
[![CI](https://github.com/willnie9/agent-skills/actions/workflows/ci.yml/badge.svg)](https://github.com/willnie9/agent-skills/actions/workflows/ci.yml)
[![Node](https://img.shields.io/badge/Node-%3E%3D20-brightgreen.svg)](./package.json)

[中文文档](./README.md) | **English**

**A production-oriented AI Skill orchestration framework for frontend engineering — built around JSON Schema contracts, Harness Hook enforcement, and Stage Gates rather than fragile prompt-only rules.**

---

## Why This Exists

AI coding assistants are good at editing single files, but multi-step workflows (design-to-module, API integration, E2E verification, bug triage) fail as context grows: steps get skipped, outputs drift, and validation is forgotten.

This repository moves critical constraints out of prompts and into a **deterministic harness layer**:

- **JSON Schema Contracts (`_shared/schemas/`)**: Every stage emits a machine-validated report (`stage-validator.mjs`).
- **Stage Gates (`_shared/lib/stage-gate.mjs`)**: Downstream stages are blocked with explicit exit codes if upstream reports fail or required artifacts are missing.
- **Harness Hooks (`hooks/`)**: Pre/PostToolUse scripts block hallucinated actions (for example, writing E2E specs before reading source code or skipping rough-to-refined phases).
- **Two Parallel Pipelines**: Feature/module delivery (`A → B → C → A.recall → D`) and bug-fix + browser verification (`yunxiao-bug-fix`, `playwright-skill`, `auto-ui-explorer`) run independently or compose cleanly.

---

## Quick Local Demo (Zero External Dependencies)

You do **not** need MasterGo, YApi, or Yunxiao credentials to try the harness locally. Requires **Node.js >= 20**:

```bash
git clone https://github.com/willnie9/agent-skills.git
cd agent-skills
npm run demo
npm test
```

`npm run demo` runs an isolated local simulation in a temp directory that:
1. Validates all example reports (`examples/stage-{a,b,c,d}-report.json`) against `_shared/schemas/stage-report.schema.json`.
2. Runs `stage-gate.mjs` to verify `pass` with artifacts (`exit 0`) and `fail` blocking (`exit 2`).
3. Runs `hooks/enforce-source-read.mjs` to show a blocked write (`exit 2`) before reading source code and a passing write (`exit 0`) once the anchor flag is present.

---

## Skill Catalog

| Skill | Track | Purpose |
| --- | --- | --- |
| `module-flow` | Feature Delivery | Orchestrates Stage A → B → C → A.recall → D |
| `master-go-to-code` | Design Input | Extracts MasterGo DSL / assets into structured DOM trees |
| `yapi-to-code` | API Input | Generates typed API modules from YApi definitions |
| `frontend-page-design` | UI Implementation | Scaffolds Vue 3 / Element Plus pages and routes |
| `mastergo-subdsl-package` | Pre-stage | Packages design child DSL + screenshots |
| `backend-gap-mock-plan` | Pre-stage | Analyzes backend gaps and writes mock-first plans |
| `yunxiao-bug-fix` | Bug Fix | Fetches ticket details, locates root cause, applies minimal fix |
| `playwright-skill` | Browser Base | Drives MCP browser actions, screenshots, and checks |
| `auto-ui-explorer` | E2E Verification | Module-level UI exploration and regression checks |

---

## Architecture & Docs

- [Chinese README (Full Guide)](./README.md)
- [Workflow Architecture](./docs/WORKFLOW.md)
- [Design Decisions](./docs/DESIGN-DECISIONS.md)
- [Hooks Overview](./hooks/README.md)
- [Example Reports](./examples/README.md)
- [Contributing](./CONTRIBUTING.md)
