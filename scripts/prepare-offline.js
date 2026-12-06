#!/usr/bin/env node
/**
 * prepare-offline.js
 * Copies index.html + assets into www/ (Capacitor webDir),
 * patches all external resource references to local equivalents,
 * neutralises Supabase/CDN calls that freeze Android WebView offline,
 * and injects bundled Inter + Tajawal fonts.
 *
 * Run: node scripts/prepare-offline.js
 */

const fs   = require('fs');
const path = require('path');

const SRC_HTML   = path.join(__dirname, '..', 'index.html');
const WWW_DIR    = path.join(__dirname, '..', 'www');
const ASSETS_SRC = path.join(__dirname, '..', 'assets');
const ASSETS_DST = path.join(WWW_DIR, 'assets');

// 1. Create www/
if (!fs.existsSync(WWW_DIR))    fs.mkdirSync(WWW_DIR,    { recursive: true });
if (!fs.existsSync(ASSETS_DST)) fs.mkdirSync(ASSETS_DST, { recursive: true });
const CASES_DST = path.join(ASSETS_DST, 'cases');
if (!fs.existsSync(CASES_DST))  fs.mkdirSync(CASES_DST,  { recursive: true });

// 2. Copy assets
function copyDir(src, dst) {
  if (!fs.existsSync(src)) { console.warn('WARN: ' + src + ' not found, skipping'); return; }
  fs.readdirSync(src).forEach(function (f) {
    var s = path.join(src, f);
    var d = path.join(dst, f);
    if (fs.statSync(s).isDirectory()) {
      if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
      copyDir(s, d);
    } else {
      fs.copyFileSync(s, d);
      console.log('  COPY  ' + path.relative(process.cwd(), d));
    }
  });
}
console.log('[1/6] Copying assets...');
copyDir(ASSETS_SRC, ASSETS_DST);

// 3. Read index.html (may already be patched by patch-android.js — that is fine)
console.log('[2/6] Patching index.html for offline use...');
let html = fs.readFileSync(SRC_HTML, 'utf8');

// 3a. Remove Google Fonts CDN link
html = html.replace(
  /<link[^>]+fonts\.googleapis\.com[^>]*>/gi,
  '<!-- [OFFLINE] Google Fonts removed - local fallback below -->'
);

// 3b. Inject local font-face CSS
var LOCAL_FONTS = [
  '<style id="offline-fonts">',
  '  @font-face { font-family:"Inter"; font-style:normal; font-weight:300 700;',
  "    src:local('Inter'),local('Inter-Regular'),local('system-ui'),local('-apple-system');",
  '    font-display:swap; }',
  '  @font-face { font-family:"Tajawal"; font-style:normal; font-weight:400 700;',
  "    src:local('Tajawal'),local('Arial'),local('Helvetica Neue'),local('sans-serif');",
  '    font-display:swap; }',
  '</style>'
].join('\n');
html = html.replace('</head>', LOCAL_FONTS + '\n</head>');

// 3c. Remove og:image / twitter:image remote URLs
html = html.replace(/(<meta[^>]+og:image[^>]+content=")[^"]*("[^>]*>)/gi,    '$1assets/preview-local.png$2');
html = html.replace(/(<meta[^>]+twitter:image[^>]+content=")[^"]*("[^>]*>)/gi,'$1assets/preview-local.png$2');

// 3d. Remove og:url pointing to GitHub Pages
html = html.replace(/(<meta[^>]+og:url[^>]+content=")[^"]*("[^>]*>)/gi, '$1.$2');

// 3e. CRITICAL FIX: Neutralise connectOptionalBackend() CDN call
// Root cause of Android APK freeze: injects cdn.jsdelivr.net/npm/@supabase/supabase-js
// Android WebView stalls this in offline mode before DOMContentLoaded fires.
var COB_RE   = /function connectOptionalBackend\(\)\s*\{[\s\S]*?\n\s*\}/;
var COB_STUB = [
  'function connectOptionalBackend() {',
  '            /* [OFFLINE-PATCH] CDN removed - resolves immediately with null */',
  '            return Promise.resolve(null);',
  '        }'
].join('\n');
if (COB_RE.test(html)) {
  html = html.replace(COB_RE, COB_STUB);
  console.log('  PATCH connectOptionalBackend() neutralised OK');
} else if (!html.includes('return Promise.resolve(null)')) {
  // Not found AND not already patched — inject override before DOMContentLoaded
  console.warn('  WARN  connectOptionalBackend() pattern not found - inserting override');
  html = html.replace(
    "document.addEventListener('DOMContentLoaded'",
    "function connectOptionalBackend(){return Promise.resolve(null);}\n"
    + "        document.addEventListener('DOMContentLoaded'"
  );
} else {
  console.log('  PATCH connectOptionalBackend() already neutralised (pre-patched)');
}

// 3f. Remove Supabase CDN script tags
html = html.replace(/<script[^>]+cdn\.jsdelivr\.net[^>]*supabase[^>]*><\/script>/gi,
  '<!-- [OFFLINE] Supabase CDN script removed -->');
html = html.replace(/<script[^>]+unpkg\.com[^>]*supabase[^>]*><\/script>/gi,
  '<!-- [OFFLINE] Supabase CDN script removed -->');

// 3g. Neutralise Supabase URLs (belt-and-suspenders)
html = html.replace(/https:\/\/[a-z0-9]+\.supabase\.co[^\s"']*/gi, './offline-disabled');

// 3h. Mark the build
html = html.replace('</title>',
  ' - Android Offline</title>\n  <meta name="axevlab3-build" content="android-offline">');

// 4. Inject Android WebView hardening (if not already injected by patch-android.js)
if (!html.includes('android-webview-patch')) {
  console.log('[3/6] Injecting Android WebView hardening...');
  var HARDENING = [
    '<script id="android-webview-patch">',
    '(function () {',
    '  window.onerror = function (m, s, l, c, e) {',
    '    console.error("[AxevLab3-ERROR] " + m + " @ " + s + ":" + l);',
    '    if (e && e.stack) console.error(e.stack);',
    '    return false;',
    '  };',
    '  window.addEventListener("unhandledrejection", function (e) {',
    '    console.error("[AxevLab3-REJECT]", e.reason);',
    '  });',
    '  document.addEventListener("DOMContentLoaded", function () {',
    '    var o = document.getElementById("welcome-overlay");',
    '    if (!o) { console.error("[AxevLab3] overlay missing!"); return; }',
    '    o.style.pointerEvents = "auto";',
    '    var done = false;',
    '    function bye() {',
    '      if (done) return; done = true;',
    '      console.log("[AxevLab3] overlay dismissed");',
    '      o.classList.add("fade-out");',
    '      setTimeout(function () { o.style.display = "none"; }, 950);',
    '    }',
    '    o.addEventListener("touchstart", function () { bye(); }, { passive: true });',
    '    o.addEventListener("touchend", function (e) {',
    '      try { e.preventDefault(); } catch (_) {}',
    '      bye();',
    '    }, { passive: false });',
    '    console.log("[AxevLab3] Android patch applied OK");',
    '  }, { once: true });',
    '})();',
    '<\/script>'
  ].join('\n');
  if (html.includes('<body')) {
    html = html.replace(/(<body[^>]*>)/, '$1\n' + HARDENING);
    console.log('  INJECT hardening after <body> OK');
  } else {
    html = html.replace('</body>', HARDENING + '\n</body>');
    console.log('  INJECT hardening before </body> OK');
  }
} else {
  console.log('[3/6] Android hardening already present (pre-patched) - skipping');
}

// 5. Write www/index.html
console.log('[4/6] Writing www/index.html...');
fs.writeFileSync(path.join(WWW_DIR, 'index.html'), html, 'utf8');

// 6. Copy preview SVG
console.log('[5/6] Copying preview assets...');
var previewSrc = path.join(__dirname, '..', 'preview.svg');
if (fs.existsSync(previewSrc)) {
  fs.copyFileSync(previewSrc, path.join(ASSETS_DST, 'preview-local.svg'));
  console.log('  COPY  assets/preview-local.svg');
}

// 7. Verify — fail build if critical patches did not apply
console.log('[6/6] Verifying patches...');
var patched = fs.readFileSync(path.join(WWW_DIR, 'index.html'), 'utf8');
var checks = [
  ['connectOptionalBackend neutralised',    patched.includes('return Promise.resolve(null)')],
  ['No jsdelivr Supabase CDN remaining',    !patched.includes('cdn.jsdelivr.net') || !patched.includes('supabase-js')],
  ['Google Fonts CDN removed',              !patched.includes('fonts.googleapis.com')],
  ['Android hardening injected',            patched.includes('android-webview-patch')],
  ['Error diagnostics injected',            patched.includes('AxevLab3-ERROR')],
  ['touchstart listener injected',          patched.includes('addEventListener("touchstart')],
];
var allOK = true;
checks.forEach(function (c) {
  console.log((c[1] ? '[OK  ] ' : '[FAIL] ') + c[0]);
  if (!c[1]) allOK = false;
});
if (!allOK) {
  console.error('\nFATAL: One or more offline patches failed. Aborting.');
  process.exit(1);
}

console.log('');
console.log('[DONE] www/ ready for: npx cap sync android');
console.log('  Patches: connectOptionalBackend->null | Supabase CDN removed | Google Fonts removed');
console.log('  Hardening: onerror+unhandledrejection logcat | touchstart+touchend overlay dismiss');
