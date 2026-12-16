#!/usr/bin/env node
// URL parser for Figma, OpenAPI, and Jira
//
// Usage:
//   node parse-urls.mjs figma   "https://www.figma.com/design/<fileKey>/App?node-id=1-23"
//   node parse-urls.mjs openapi "https://api.example.com/openapi.json"
//   node parse-urls.mjs jira    "https://your-org.atlassian.net/browse/PROJ-123"
//
// Output JSON:
//   figma   -> { fileKey, nodeId }
//   openapi -> { specUrl, baseUrl }
//   jira    -> { issueKey, host }
//
// Exit codes: 0=ok, 1=parse error, 2=bad args

const [, , kind, url] = process.argv;

if (!kind || !url) {
  console.error('Usage: node parse-urls.mjs <kind> <url>');
  console.error('  kind: figma | openapi | jira');
  process.exit(2);
}

const parsers = {
  figma(u) {
    // Supports:
    //   https://www.figma.com/design/<fileKey>/<name>?node-id=1-23
    //   https://www.figma.com/file/<fileKey>/<name>?node-id=1%3A23
    const m = u.match(/figma\.com\/(?:design|file)\/([a-zA-Z0-9]+)/);
    if (!m) throw new Error('Invalid Figma URL: expected figma.com/design/<fileKey> or figma.com/file/<fileKey>');
    const fileKey = m[1];
    const decoded = decodeURIComponent(u);
    const nm = decoded.match(/[?&]node-id=([0-9]+[:-][0-9]+)/);
    if (!nm) throw new Error('Missing node-id query parameter in Figma URL (e.g. ?node-id=1-23)');
    return { fileKey, nodeId: nm[1].replace('-', ':') };
  },
  openapi(u) {
    const parsed = new URL(u);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      throw new Error('OpenAPI URL must use http or https');
    }
    return { specUrl: parsed.href, baseUrl: parsed.origin };
  },
  jira(u) {
    const m = u.match(/([A-Z][A-Z0-9]+-\d+)/);
    if (!m) throw new Error('Invalid Jira URL: could not find issue key (e.g. PROJ-123)');
    const hostMatch = u.match(/^(https?:\/\/[^/]+)/);
    return { issueKey: m[1], host: hostMatch?.[1] || '' };
  },
};

if (!parsers[kind]) {
  console.error(`Unsupported kind: ${kind}`);
  process.exit(2);
}

try {
  const result = parsers[kind](url);
  console.log(JSON.stringify(result));
  process.exit(0);
} catch (e) {
  console.error(`❌ ${e.message}`);
  process.exit(1);
}
