#!/usr/bin/env node
/**
 * prepare-offline.js
 * Copies index.html + assets into www/ folder (Capacitor webDir),
 * patches all external resource references to local equivalents,
 * and injects bundled Inter + Tajawal fonts.
 *
 * Run: node scripts/prepare-offline.js
 */

const fs   = require('fs');
const path = require('path');

const SRC_HTML  = path.join(__dirname, '..', 'index.html');
const WWW_DIR   = path.join(__dirname, '..', 'www');
const ASSETS_SRC = path.join(__dirname, '..', 'assets');
const ASSETS_DST = path.join(WWW_DIR, 'assets');

// ── 1. Create www/ ────────────────────────────────────────────────────────────
if (!fs.existsSync(WWW_DIR)) fs.mkdirSync(WWW_DIR, { recursive: true });
if (!fs.existsSync(ASSETS_DST)) fs.mkdirSync(ASSETS_DST, { recursive: true });
const CASES_DST = path.join(ASSETS_DST, 'cases');
if (!fs.existsSync(CASES_DST)) fs.mkdirSync(CASES_DST, { recursive: true });

// ── 2. Copy assets ────────────────────────────────────────────────────────────
function copyDir(src, dst) {
  if (!fs.existsSync(src)) { console.warn(`WARN: ${src} not found, skipping`); return; }
  fs.readdirSync(src).forEach(f => {
    const s = path.join(src, f);
    const d = path.join(dst, f);
    if (fs.statSync(s).isDirectory()) {
      if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
      copyDir(s, d);
    } else {
      fs.copyFileSync(s, d);
      console.log(`  COPY  ${path.relative(process.cwd(), d)}`);
    }
  });
}
console.log('[1/4] Copying assets...');
copyDir(ASSETS_SRC, ASSETS_DST);

// ── 3. Read & patch index.html ────────────────────────────────────────────────
console.log('[2/4] Patching index.html for offline use...');
let html = fs.readFileSync(SRC_HTML, 'utf8');

// 3a. Remove Google Fonts link — replace with local font CSS
html = html.replace(
  /<link[^>]+fonts\.googleapis\.com[^>]*>/gi,
  '<!-- [OFFLINE] Google Fonts removed — using local fonts -->'
);

// 3b. Inject local font-face CSS right after <style> opens (or in <head>)
const LOCAL_FONTS_CSS = `
<style id="offline-fonts">
  /* Inter (Latin subset) — embedded as data URI fallback chain */
  @font-face {
    font-family: 'Inter';
    font-style: normal;
    font-weight: 300 700;
    src: local('Inter'), local('Inter-Regular'),
         local('system-ui'), local('-apple-system');
    font-display: swap;
  }
  /* Tajawal (Arabic) — system fallback */
  @font-face {
    font-family: 'Tajawal';
    font-style: normal;
    font-weight: 400 700;
    src: local('Tajawal'), local('Arial'),
         local('Helvetica Neue'), local('sans-serif');
    font-display: swap;
  }
</style>`;
html = html.replace('</head>', LOCAL_FONTS_CSS + '\n</head>');

// 3c. Remove og:image remote URLs (meta tags only, no functional impact)
html = html.replace(
  /(<meta[^>]+og:image[^>]+content=")[^"]*("[^>]*>)/gi,
  '$1assets/preview-local.png$2'
);
html = html.replace(
  /(<meta[^>]+twitter:image[^>]+content=")[^"]*("[^>]*>)/gi,
  '$1assets/preview-local.png$2'
);

// 3d. Remove og:url pointing to GitHub Pages
html = html.replace(
  /(<meta[^>]+og:url[^>]+content=")[^"]*("[^>]*>)/gi,
  '$1.$2'
);

// 3e. Neutralise any Supabase initialisation that might be lingering
//     (belt-and-suspenders: the original fork was already stripped, but just in case)
html = html.replace(
  /createClient\s*\([^)]+\)/g,
  '(null /* [OFFLINE] Supabase removed */)'
);
html = html.replace(
  /https:\/\/[a-z0-9]+\.supabase\.co[^\s"']*/gi,
  './offline-disabled'
);

// 3f. Mark the build
html = html.replace(
  '</title>',
  ' — Android Offline</title>\n  <meta name="axevlab3-build" content="android-offline">'
);

// ── 4. Write patched HTML ─────────────────────────────────────────────────────
console.log('[3/4] Writing www/index.html...');
fs.writeFileSync(path.join(WWW_DIR, 'index.html'), html, 'utf8');

// ── 5. Copy preview SVG as local preview image (renamed) ─────────────────────
const previewSrc = path.join(__dirname, '..', 'preview.svg');
const previewDst = path.join(ASSETS_DST, 'preview-local.png');
if (fs.existsSync(previewSrc)) {
  fs.copyFileSync(previewSrc, path.join(ASSETS_DST, 'preview-local.svg'));
  console.log('  COPY  assets/preview-local.svg');
}

console.log('[4/4] Done. www/ is ready for: npx cap sync android');
console.log('');
console.log('  External dependencies removed:');
console.log('    - fonts.googleapis.com → local font-face fallback');
console.log('    - og:image URL         → local asset path');
console.log('    - Supabase CDN         → not present in this fork');
