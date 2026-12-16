import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VALIDATOR = path.join(ROOT, '_shared/lib/stage-validator.mjs');
const GATE = path.join(ROOT, '_shared/lib/stage-gate.mjs');
const REPORT_SCHEMA = path.join(ROOT, '_shared/schemas/stage-report.schema.json');
const HOOK_SOURCE_READ = path.join(ROOT, 'hooks/enforce-source-read.mjs');
const HOOK_ROUGH_FIRST = path.join(ROOT, 'hooks/enforce-rough-first.mjs');
const HOOK_JIRA_COMMENT = path.join(ROOT, 'hooks/validate-jira-comment.mjs');
const PARSE_URLS = path.join(ROOT, '_shared/lib/parse-urls.mjs');

function runScript(script, args = [], { env, input } = {}) {
  return spawnSync(process.execPath, [script, ...args], {
    cwd: ROOT,
    env: { ...process.env, ...env },
    input: input === undefined ? undefined : JSON.stringify(input),
    encoding: 'utf-8',
  });
}

test('stage-validator validates all example stage reports and rejects invalid data', (t) => {
  for (const stage of ['a', 'b', 'c', 'd']) {
    const res = runScript(VALIDATOR, [
      path.join(ROOT, `examples/stage-${stage}-report.json`),
      REPORT_SCHEMA,
    ]);
    assert.equal(res.status, 0, `stage-${stage}-report.json failed: ${res.stderr}`);
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'validator-test-'));
  t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));

  const invalidPath = path.join(tmpDir, 'bad-report.json');
  fs.writeFileSync(invalidPath, JSON.stringify({ stage: 'Z', verdict: 'unknown' }));
  const badRes = runScript(VALIDATOR, [invalidPath, REPORT_SCHEMA]);
  assert.equal(badRes.status, 1);

  const missingRes = runScript(VALIDATOR, [path.join(tmpDir, 'missing.json'), REPORT_SCHEMA]);
  assert.equal(missingRes.status, 2);

  const argRes = runScript(VALIDATOR, []);
  assert.equal(argRes.status, 3);
});

test('stage-gate enforces report presence, verdict, and required artifacts', (t) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-test-'));
  t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));

  const artifact = path.join(tmpDir, 'artifact.json');
  fs.writeFileSync(artifact, '{}');

  const okRes = runScript(GATE, [
    `--report=${path.join(ROOT, 'examples/stage-a-report.json')}`,
    `--require-artifacts=${artifact}`,
  ]);
  assert.equal(okRes.status, 0);

  const missingReport = runScript(GATE, [`--report=${path.join(tmpDir, 'none.json')}`]);
  assert.equal(missingReport.status, 1);

  const failReport = path.join(tmpDir, 'fail.json');
  fs.writeFileSync(failReport, JSON.stringify({ stage: 'B', verdict: 'fail' }));
  const failRes = runScript(GATE, [`--report=${failReport}`]);
  assert.equal(failRes.status, 2);

  const missingArtifactRes = runScript(GATE, [
    `--report=${path.join(ROOT, 'examples/stage-a-report.json')}`,
    `--require-artifacts=${path.join(tmpDir, 'missing-artifact.json')}`,
  ]);
  assert.equal(missingArtifactRes.status, 3);

  const badArgRes = runScript(GATE, []);
  assert.equal(badArgRes.status, 4);
});

test('enforce-source-read blocks SP write without source-read flag and allows after flag', (t) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hook-src-'));
  t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));

  const env = { CLAUDE_PROJECT_DIR: tmpDir };
  const spEvent = {
    tool_name: 'Write',
    tool_input: {
      file_path: path.join(tmpDir, '.claude/skills/auto-ui-explorer/output/orders/SP-01.json'),
    },
  };

  const blocked = runScript(HOOK_SOURCE_READ, [], { env, input: spEvent });
  assert.equal(blocked.status, 2);
  assert.match(blocked.stderr, /hook block/);

  const flagDir = path.join(tmpDir, '.claude/state/auto-ui-explorer');
  fs.mkdirSync(flagDir, { recursive: true });
  fs.writeFileSync(path.join(flagDir, 'source-read-orders.flag'), '1');

  const passed = runScript(HOOK_SOURCE_READ, [], { env, input: spEvent });
  assert.equal(passed.status, 0);

  const nonSp = runScript(HOOK_SOURCE_READ, [], {
    env,
    input: { tool_name: 'Write', tool_input: { file_path: path.join(tmpDir, 'README.md') } },
  });
  assert.equal(nonSp.status, 0);
});

test('enforce-rough-first blocks refined dom-tree write when phase is rough-needed', (t) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hook-rough-'));
  t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));

  const outDir = path.join(tmpDir, '.claude/skills/figma-to-code/output');
  fs.mkdirSync(outDir, { recursive: true });
  const targetFile = path.join(outDir, 'dom-tree-refined.json');
  const event = {
    tool_name: 'Write',
    tool_input: { file_path: targetFile },
  };

  const blocked = runScript(HOOK_ROUGH_FIRST, [], { input: event });
  assert.equal(blocked.status, 2);
  assert.match(blocked.stderr, /hook block/);

  fs.writeFileSync(path.join(outDir, '.workflow-phase'), 'preview-needed');
  const passed = runScript(HOOK_ROUGH_FIRST, [], { input: event });
  assert.equal(passed.status, 0);
});

test('parse-urls parses figma, openapi, and jira URLs and rejects invalid ones', () => {
  const figma = runScript(PARSE_URLS, [
    'figma',
    'https://www.figma.com/design/abc123XYZ/MyApp?node-id=12-34',
  ]);
  assert.equal(figma.status, 0);
  assert.deepEqual(JSON.parse(figma.stdout), { fileKey: 'abc123XYZ', nodeId: '12:34' });

  const openapi = runScript(PARSE_URLS, ['openapi', 'https://api.example.com/v1/openapi.json']);
  assert.equal(openapi.status, 0);
  assert.deepEqual(JSON.parse(openapi.stdout), {
    specUrl: 'https://api.example.com/v1/openapi.json',
    baseUrl: 'https://api.example.com',
  });

  const jira = runScript(PARSE_URLS, ['jira', 'https://acme.atlassian.net/browse/PROJ-42']);
  assert.equal(jira.status, 0);
  assert.deepEqual(JSON.parse(jira.stdout), {
    issueKey: 'PROJ-42',
    host: 'https://acme.atlassian.net',
  });

  const bad = runScript(PARSE_URLS, ['figma', 'https://example.com/not-figma']);
  assert.equal(bad.status, 1);
});

test('validate-jira-comment blocks empty body and allows non-matching tools', () => {
  const blocked = runScript(HOOK_JIRA_COMMENT, [], {
    input: { tool_name: 'mcp__jira__add_comment', tool_input: { body: '   ' } },
  });
  assert.equal(blocked.status, 2);

  const ignored = runScript(HOOK_JIRA_COMMENT, [], {
    input: { tool_name: 'Read', tool_input: {} },
  });
  assert.equal(ignored.status, 0);
});
