#!/usr/bin/env node
/**
 * Zero-dependency local demo for Agent Skill Pipeline.
 * Exercises Schema validation, Stage Gate checks, and Harness Hooks
 * in an isolated temp workspace using the real scripts in `_shared/` and `hooks/`.
 *
 * Usage: node demo/run-demo.mjs (or: npm run demo)
 */

import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const validator = path.join(ROOT, '_shared/lib/stage-validator.mjs');
const gate = path.join(ROOT, '_shared/lib/stage-gate.mjs');
const schema = path.join(ROOT, '_shared/schemas/stage-report.schema.json');
const hookSourceRead = path.join(ROOT, 'hooks/enforce-source-read.mjs');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-skills-demo-'));

function runNode(script, args, { env, input } = {}) {
  return spawnSync(process.execPath, [script, ...args], {
    cwd: ROOT,
    env: { ...process.env, ...env },
    input: input ? JSON.stringify(input) : undefined,
    encoding: 'utf-8',
  });
}

try {
  console.log('=== Agent Skill Pipeline Local Demo ===\n');

  // 1. Validate all example stage reports (A -> B -> C -> D) against the JSON Schema
  console.log('1. Validating example stage reports (A -> B -> C -> D) with stage-validator.mjs...');
  for (const stage of ['a', 'b', 'c', 'd']) {
    const reportPath = path.join(ROOT, `examples/stage-${stage}-report.json`);
    execFileSync(process.execPath, [validator, reportPath, schema], { stdio: 'inherit' });
  }

  // 2. Demonstrate Stage Gate passing with artifacts and blocking on failure
  console.log('\n2. Running stage-gate.mjs checks...');
  const artifact = path.join(tmpDir, 'dom-tree.json');
  fs.writeFileSync(artifact, '{"nodes": []}');

  const passRes = runNode(gate, [
    `--report=${path.join(ROOT, 'examples/stage-a-report.json')}`,
    `--require-artifacts=${artifact}`,
  ]);
  assert.equal(passRes.status, 0);
  console.log(`   [PASS] Stage A gate exited ${passRes.status}`);

  const failReport = path.join(tmpDir, 'stage-c-fail.json');
  fs.writeFileSync(
    failReport,
    JSON.stringify({
      stage: 'C',
      skill: 'frontend-page-design',
      module: 'demo',
      timestamp: new Date().toISOString(),
      verdict: 'fail',
    }),
  );
  const blockGateRes = runNode(gate, [`--report=${failReport}`]);
  assert.equal(blockGateRes.status, 2);
  console.log(`   [BLOCKED] Failed Stage C gate exited ${blockGateRes.status} (as expected)`);

  // 3. Demonstrate Harness Hook blocking SP test generation before source read
  console.log('\n3. Running enforce-source-read.mjs hook check...');
  const env = { CLAUDE_PROJECT_DIR: tmpDir };
  const hookEvent = {
    tool_name: 'Write',
    tool_input: {
      file_path: path.join(tmpDir, '.claude/skills/auto-ui-explorer/output/demo/SP-01.json'),
    },
  };

  const hookBlocked = runNode(hookSourceRead, [], { env, input: hookEvent });
  assert.equal(hookBlocked.status, 2);
  console.log(`   [BLOCKED] Write SP-01 before reading source -> exit ${hookBlocked.status}`);

  const flagDir = path.join(tmpDir, '.claude/state/auto-ui-explorer');
  fs.mkdirSync(flagDir, { recursive: true });
  fs.writeFileSync(path.join(flagDir, 'source-read-demo.flag'), '1');

  const hookPassed = runNode(hookSourceRead, [], { env, input: hookEvent });
  assert.equal(hookPassed.status, 0);
  console.log(`   [PASS] Write SP-01 after source-read flag -> exit ${hookPassed.status}`);

  console.log('\nDemo completed: Schema validation, Stage Gate, and Harness Hook all verified.');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
