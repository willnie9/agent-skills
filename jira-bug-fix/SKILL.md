---
name: jira-bug-fix
description: End-to-end Jira bug-fix workflow: fetch Jira issue details, locate root cause in source code, apply a minimal fix with regression tests, and post a schema-validated comment.
---

# jira-bug-fix (Track B: Bug Fix)

Handles business bug tickets from Jira (`https://<org>.atlassian.net/browse/PROJ-123`).

## Workflow

1. **Parse Ticket**: Run `node _shared/lib/parse-urls.mjs jira "<url>"` to extract `{ issueKey, host }`.
2. **Fetch Context**: Read the Jira issue description, comments, reproduction steps, and attachments via Jira MCP / REST API.
3. **Locate & Reproduce**: Inspect the relevant source files, reproduce the bug with a failing test or browser check (`playwright-skill`), and identify the minimal root-cause fix.
4. **Fix & Verify**: Apply the minimal fix, add a regression test, and run `tsc --noEmit` + tests.
5. **Report Back**: Post a structured resolution comment following `jira-bug-fix/config/jira-comment.schema.json` (enforced by `hooks/validate-jira-comment.mjs`).
