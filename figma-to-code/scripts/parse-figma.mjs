#!/usr/bin/env node
/**
 * Convert a Figma REST API / MCP node JSON file into `dom-tree.json`
 * conforming to `figma-to-code/schemas/dom-tree-v1.schema.json`.
 *
 * Usage:
 *   node parse-figma.mjs <figma-node.json> <out-dom-tree.json>
 */

import fs from 'node:fs';
import path from 'node:path';

const [, , inputPath, outputPath] = process.argv;
if (!inputPath || !outputPath) {
  console.error('Usage: node parse-figma.mjs <figma-node.json> <out-dom-tree.json>');
  process.exit(2);
}

const raw = JSON.parse(fs.readFileSync(inputPath, 'utf-8'));

function unwrapRootNode(data) {
  if (data.nodes && typeof data.nodes === 'object') {
    const first = Object.values(data.nodes)[0];
    if (first?.document) return first.document;
  }
  if (data.document) return data.document;
  return data;
}

function rgbaToHex(color) {
  if (!color || typeof color.r !== 'number') return undefined;
  const toHex = (v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0');
  return `#${toHex(color.r)}${toHex(color.g)}${toHex(color.b)}`;
}

function hasImageFill(node) {
  return Array.isArray(node.fills) && node.fills.some((f) => f.visible !== false && f.type === 'IMAGE');
}

function mapTag(node) {
  if (node.type === 'TEXT') return 'span';
  if (hasImageFill(node)) return 'img';
  if (node.type === 'VECTOR' || node.type === 'BOOLEAN_OPERATION') return 'svg';
  return 'div';
}

function sanitizeAssetName(name = 'asset') {
  return name.toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-|-$/g, '') || 'asset';
}

function extractStyle(node) {
  const style = {};
  const box = node.absoluteBoundingBox;
  if (box) {
    if (typeof box.width === 'number') style.width = `${Math.round(box.width)}px`;
    if (typeof box.height === 'number') style.height = `${Math.round(box.height)}px`;
  }
  if (node.layoutMode === 'HORIZONTAL' || node.layoutMode === 'VERTICAL') {
    style.display = 'flex';
    style['flex-direction'] = node.layoutMode === 'VERTICAL' ? 'column' : 'row';
    if (typeof node.itemSpacing === 'number') style.gap = `${Math.round(node.itemSpacing)}px`;
  }
  if (typeof node.cornerRadius === 'number' && node.cornerRadius > 0) {
    style['border-radius'] = `${Math.round(node.cornerRadius)}px`;
  }
  const solidFill = Array.isArray(node.fills)
    ? node.fills.find((f) => f.visible !== false && f.type === 'SOLID' && f.color)
    : undefined;
  if (solidFill) {
    const hex = rgbaToHex(solidFill.color);
    if (hex) {
      if (node.type === 'TEXT') style.color = hex;
      else style.background = hex;
    }
  }
  if (node.type === 'TEXT' && node.style) {
    if (typeof node.style.fontSize === 'number') style['font-size'] = `${Math.round(node.style.fontSize)}px`;
    if (typeof node.style.fontWeight === 'number') style['font-weight'] = node.style.fontWeight;
  }
  return style;
}

function convertNode(node) {
  const tag = mapTag(node);
  const attrs = {};
  if (node.name) attrs['data-name'] = node.name;
  if (node.id) attrs.id = String(node.id);
  if (tag === 'img') {
    attrs.src = `@/assets/images/${sanitizeAssetName(node.name)}.png`;
  }
  if (tag === 'svg') {
    const w = Math.round(node.absoluteBoundingBox?.width || 24);
    const h = Math.round(node.absoluteBoundingBox?.height || 24);
    attrs.viewBox = `0 0 ${w} ${h}`;
    attrs.width = w;
    attrs.height = h;
  }

  const out = { tag, attrs };
  const style = extractStyle(node);
  if (Object.keys(style).length > 0) out.style = style;
  if (tag === 'span') out.text = node.characters ?? node.name ?? '';
  if (tag === 'div' && Array.isArray(node.children) && node.children.length > 0) {
    out.children = node.children.filter((c) => c.visible !== false).map(convertNode);
  }
  return out;
}

const domTree = convertNode(unwrapRootNode(raw));
fs.mkdirSync(path.dirname(path.resolve(outputPath)), { recursive: true });
fs.writeFileSync(outputPath, JSON.stringify(domTree, null, 2) + '\n');
console.log(`Generated dom-tree.json -> ${outputPath}`);
