#!/usr/bin/env node
/**
 * Generate `types.ts`, `api.ts`, and `mock.ts` from an OpenAPI 3.0/3.1 JSON spec.
 *
 * Usage:
 *   node parse-openapi.mjs <openapi.json> <out-dir>
 */

import fs from 'node:fs';
import path from 'node:path';

const [, , specPath, outDir] = process.argv;
if (!specPath || !outDir) {
  console.error('Usage: node parse-openapi.mjs <openapi.json> <out-dir>');
  process.exit(2);
}

const spec = JSON.parse(fs.readFileSync(specPath, 'utf-8'));

function mapTsType(schema) {
  if (!schema) return 'unknown';
  if (schema.$ref) return schema.$ref.split('/').pop();
  if (schema.enum) return schema.enum.map((v) => JSON.stringify(v)).join(' | ');
  if (schema.type === 'integer' || schema.type === 'number') return 'number';
  if (schema.type === 'boolean') return 'boolean';
  if (schema.type === 'string') return 'string';
  if (schema.type === 'array') return `Array<${mapTsType(schema.items)}>`;
  if (schema.type === 'object' && schema.properties) {
    const req = new Set(schema.required || []);
    const fields = Object.entries(schema.properties).map(([k, v]) => {
      const opt = req.has(k) ? '' : '?';
      return `  ${k}${opt}: ${mapTsType(v)};`;
    });
    return `{\n${fields.join('\n')}\n}`;
  }
  return 'Record<string, unknown>';
}

function toCamel(str) {
  return str
    .replace(/[^a-zA-Z0-9]+(.)/g, (_, c) => c.toUpperCase())
    .replace(/^[A-Z]/, (c) => c.toLowerCase());
}

const schemas = spec.components?.schemas || {};
const typeLines = ['// Auto-generated from OpenAPI spec\n'];
for (const [name, schema] of Object.entries(schemas)) {
  if (schema.type === 'object' && schema.properties) {
    typeLines.push(`export interface ${name} ${mapTsType(schema)}\n`);
  } else {
    typeLines.push(`export type ${name} = ${mapTsType(schema)};\n`);
  }
}

const apiLines = ["import type * as Types from './types';\n"];
const mockEntries = [];
const methods = ['get', 'post', 'put', 'patch', 'delete'];

for (const [routePath, pathItem] of Object.entries(spec.paths || {})) {
  for (const method of methods) {
    const op = pathItem?.[method];
    if (!op) continue;
    const fnName = op.operationId ? toCamel(op.operationId) : toCamel(`${method}_${routePath}`);
    const reqSchema = op.requestBody?.content?.['application/json']?.schema;
    const resSchema =
      op.responses?.['200']?.content?.['application/json']?.schema ||
      op.responses?.['201']?.content?.['application/json']?.schema;
    const reqType = reqSchema ? `Types.${mapTsType(reqSchema)}` : undefined;
    const resType = resSchema ? `Types.${mapTsType(resSchema)}` : 'unknown';
    const argSig = reqType ? `payload: ${reqType}` : '';
    const fetchOpts = reqType
      ? `{ method: '${method.toUpperCase()}', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }`
      : `{ method: '${method.toUpperCase()}' }`;
    apiLines.push(
      `export async function ${fnName}(${argSig}): Promise<${resType}> {\n` +
        `  const res = await fetch('${routePath}', ${fetchOpts});\n` +
        `  if (!res.ok) throw new Error(\`HTTP \${res.status}\`);\n` +
        `  return res.json() as Promise<${resType}>;\n` +
        `}\n`,
    );
    mockEntries.push(`  '${method.toUpperCase()} ${routePath}': () => ({ ok: true }),`);
  }
}

const mockLines = [
  '// Auto-generated OpenAPI mock handlers\n',
  'export const mockHandlers: Record<string, () => unknown> = {',
  ...mockEntries,
  '};\n',
];

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'types.ts'), typeLines.join('\n'));
fs.writeFileSync(path.join(outDir, 'api.ts'), apiLines.join('\n'));
fs.writeFileSync(path.join(outDir, 'mock.ts'), mockLines.join('\n'));
console.log(`Generated types.ts, api.ts, mock.ts -> ${outDir}`);
