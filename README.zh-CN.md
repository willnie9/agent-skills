# Agent Skill Pipeline · 多智能体技能编排框架

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Skills](https://img.shields.io/badge/Skills-9-blue.svg)](#skill-清单)
[![CI](https://github.com/willnie9/agent-skills/actions/workflows/ci.yml/badge.svg)](https://github.com/willnie9/agent-skills/actions/workflows/ci.yml)
[![Stack](https://img.shields.io/badge/Stack-React%20%7C%20Tailwind%20%7C%20shadcn%2Fui%20%7C%20Figma%20%7C%20OpenAPI%20%7C%20Jira-blue.svg)](#两层架构架构通用实现可换)

[English](./README.md) | **简体中文**

> **需要使用 Vue 3 + Element Plus + MasterGo + YApi + 阿里云效？**  
> 请直接切换至 [`stack/vue3-mastergo-yunxiao`](https://github.com/willnie9/agent-skills/tree/stack/vue3-mastergo-yunxiao) 分支。

**面向前端工程化研发的 AI Skill 体系——「模块开发」与「Jira 缺陷修复 / 浏览器验证」两条平行主线，按需独立触发或自由组合。**

用 **JSON Schema 硬契约 + Harness Hook 拦截 + Stage Gate 门禁** 替代纯 prompt 约束——上下文越长 AI 越漂移，单靠 prompt 约束不可靠，必须把约束做进 harness 层。

---

## 本地零依赖快速体验（Quick Demo）

无需 Figma / OpenAPI / Jira 账号即可在本地直接体验 Schema 校验、Stage Gate 门禁与 Hook 拦截（要求 Node.js >= 20）：

```bash
git clone https://github.com/willnie9/agent-skills.git
cd agent-skills
npm run demo
npm test
```

---

## 两层架构：架构通用，实现可换

- **架构层（通用）**：JSON Schema 硬契约 / `SKILL.md` 决策树 / Step 0 自检 / Harness Hook 拦截 / Stage Gate 门禁。
- **实现层（可替换适配器）**：
  - **`master` 默认主线**：`Figma + OpenAPI + React / TypeScript / Tailwind CSS / shadcn/ui + Jira + Playwright`
  - **[`stack/vue3-mastergo-yunxiao`](https://github.com/willnie9/agent-skills/tree/stack/vue3-mastergo-yunxiao) 分支**：`MasterGo + YApi + Vue 3 / Element Plus + 阿里云效 + Playwright`

---

## Skill 清单

> **适配器状态说明**：核心 Harness 底座（`_shared/`、`hooks/`、`module-flow`、`examples/`、`tests/`、`demo/`）已通过 `npm test` 与 `npm run demo` 验证。`figma-to-code` 与 `openapi-to-code` 下的 `scripts/` 目前为从 [`stack/vue3-mastergo-yunxiao`](https://github.com/willnie9/agent-skills/tree/stack/vue3-mastergo-yunxiao) 迁移过来的**参考模板（WIP / Reference）**，实际接入项目时需按你的 Figma / OpenAPI MCP 或 REST 接口替换数据解析脚本。

| Skill | 所属主线 | 状态 | 职责说明 |
| --- | --- | --- | --- |
| `module-flow` | 功能开发流 | Ready | 编排 Stage A → B → C → A.recall → D |
| `figma-to-code` | 设计输入（Stage A） | WIP / Reference | 通过 Figma MCP / REST API 提取节点树、Token 与图片资源 |
| `openapi-to-code` | 接口输入（Stage B） | WIP / Reference | 从 OpenAPI 3.x 生成 TS 类型、API 请求函数与 Mock |
| `frontend-page-design` | 页面开发（Stage C） | Reference | 生成 React + Tailwind CSS + shadcn/ui 页面与路由 |
| `figma-subdsl-package` | 前置交付包 | WIP / Reference | 打包 Figma 子节点与截图供下游消费 |
| `backend-gap-mock-plan` | 前置接口分析 | Ready | 分析后端接口缺口并输出 mock-first 方案 |
| `jira-bug-fix` | 缺陷修复（主线 B） | Reference | 拉取 Jira 工单、源码定位、最小化修复与评论回填 |
| `playwright-skill` | 浏览器底座 | Ready | 通用 MCP 浏览器操作、截图与冒烟验证 |
| `auto-ui-explorer` | E2E 验收（Stage D） | Ready | 全模块 UI 探索与增量回归验证 |

---

## 更多文档

- [English README](./README.md)
- [工作流详解](./docs/WORKFLOW.md)
- [设计决策](./docs/DESIGN-DECISIONS.md)
- [Hooks 门禁说明](./hooks/README.md)
- [Stage Report 示例](./examples/README.md)
- [贡献指南](./CONTRIBUTING.md)
