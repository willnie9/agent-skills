---
name: openapi-to-code
description: Generate TypeScript types, typed API client functions, and mock data from OpenAPI 3.0/3.1 (`openapi.json` / `.yaml`) definitions for Stage B of `module-flow`.
---

# openapi-to-code (Stage B)

Generates typed API modules and optional mocks from an OpenAPI 3.x specification into `<config.structure.apiDir>/<module>/` (`types.ts`, `api.ts`, `mock.ts`).

## Workflow

1. **Parse Spec Source**: Run `node _shared/lib/parse-urls.mjs openapi "<specUrl>"` (or read a local `openapi.json` / `openapi.yaml`).
2. **Extract Endpoints**: Resolve paths, request/response schemas, query parameters, and error wrappers (`<config.conventions.responseWrappers>`).
3. **Generate Modules**:
   - `types.ts`: Request/response TypeScript interfaces.
   - `api.ts`: Typed functions calling `<config.conventions.httpClient>`.
   - `mock.ts`: Realistic mock handlers when backend endpoints are not live yet.
4. **Emit Stage Report**: Write `.claude/results/<module>/stage-b-report.json` and validate against `_shared/schemas/stage-report.schema.json`.
