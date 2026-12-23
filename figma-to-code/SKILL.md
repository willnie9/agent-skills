---
name: figma-to-code
description: Extract Figma design trees, design tokens, SVG paths, and image assets via Figma MCP / REST API into Stage A artifacts (`dom-tree.json`, `svg-paths.json`, image files) for `module-flow` and `frontend-page-design`.
---

# figma-to-code (Stage A)

Converts a Figma frame or component (`https://www.figma.com/design/<fileKey>/...?node-id=<nodeId>`) into structured Stage A artifacts validated by `_shared/schemas/stage-report.schema.json`.

## Workflow

1. **Parse URL**: Run `node _shared/lib/parse-urls.mjs figma "<url>"` to extract `{ fileKey, nodeId }`.
2. **Rough Extraction**: Fetch the node tree and design tokens via Figma MCP (`get_design_context` / `get_metadata`) or Figma REST API, writing raw output to `figma-to-code/output/<module>/` and setting `.workflow-phase` to `preview-needed`.
3. **Refined DOM Tree**: Refine layout hierarchy, spacing, typography, and color tokens into `dom-tree.json` and `svg-paths.json` (guarded by `hooks/enforce-rough-first.mjs`).
4. **Assets**: Export raster icons/images into `<config.structure.imgDirBase>/<module>/`.
5. **Emit Stage Report**: Write `.claude/results/<module>/stage-a-report.json` with `verdict: "pass" | "warn" | "fail"` and validate with `_shared/lib/stage-validator.mjs`.
