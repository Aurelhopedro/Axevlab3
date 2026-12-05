#!/usr/bin/env node
/**
 * offline-audit.js
 * Scans all HTML/JS/CSS files in the project and reports
 * every external network reference found.
 *
 * Run: node scripts/offline-audit.js
 * Output: console + writes OFFLINE-AUDIT-RESULTS.md
 */

const fs   = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

// Patterns that indicate external network calls
const PATTERNS = [
  { name: 'HTTP/HTTPS URL',     re: /https?:\/\/[^\s"'`<>)\]]+/g },
  { name: 'fetch()',            re: /\bfetch\s*\(/g },
  { name: 'XMLHttpRequest',     re: /new\s+XMLHttpRequest\s*\(/g },
  { name: 'WebSocket',          re: /new\s+WebSocket\s*\(/g },
  { name: 'Supabase',           re: /supabase|createClient/gi },
  { name: 'CDN script',         re: /<script[^>]+src=["'][^"']*(?:cdn|unpkg|jsdelivr|cloudflare|googleapis)[^"']*["']/gi },
  { name: 'External stylesheet', re: /<link[^>]+href=["'][^"']*(?:fonts\.|cdn\.|unpkg\.)[^"']*["']/gi },
  { name: 'External image src', re: /src=["']https?:\/\/[^"']+["']/gi },
];

const SKIP_DIRS  = ['node_modules', '.git', 'android', 'www', '.github'];
const SCAN_EXTS  = ['.html', '.js', '.css', '.ts'];

const findings = [];

function scanFile(filePath) {
  const rel  = path.relative(ROOT, filePath);
  const text = fs.readFileSync(filePath, 'utf8');
  const lines = text.split('\n');

  PATTERNS.forEach(({ name, re }) => {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text)) !== null) {
      // Find line number
      const lineIdx = text.substring(0, m.index).split('\n').length;
      findings.push({
        file: rel,
        line: lineIdx,
        type: name,
        match: m[0].substring(0, 120),
      });
    }
  });
}

function walk(dir) {
  fs.readdirSync(dir).forEach(name => {
    if (SKIP_DIRS.includes(name)) return;
    const full = path.join(dir, name);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) { walk(full); return; }
    if (SCAN_EXTS.includes(path.extname(name))) scanFile(full);
  });
}

console.log('Scanning project for external network references...\n');
walk(ROOT);

if (findings.length === 0) {
  console.log('✅  No external network references found.');
} else {
  console.log(`Found ${findings.length} reference(s):\n`);
  findings.forEach(f => {
    console.log(`  [${f.type}] ${f.file}:${f.line}`);
    console.log(`    ${f.match}\n`);
  });
}

// Write markdown report
const lines = [
  '# Offline Audit Results',
  '',
  `Generated: ${new Date().toISOString()}`,
  '',
  `Total external references found: **${findings.length}**`,
  '',
  '| File | Line | Type | Match |',
  '|------|------|------|-------|',
  ...findings.map(f =>
    `| \`${f.file}\` | ${f.line} | ${f.type} | \`${f.match.replace(/\|/g,'\\|')}\` |`
  ),
];
fs.writeFileSync(path.join(ROOT, 'OFFLINE-AUDIT-RESULTS.md'), lines.join('\n'), 'utf8');
console.log('\nReport written to OFFLINE-AUDIT-RESULTS.md');
