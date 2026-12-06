#!/usr/bin/env node
/**
 * patch-android.js
 * Patches index.html in-place BEFORE prepare-offline.js runs.
 * Fixes the Android WebView freeze caused by CDN script injection.
 *
 * Usage: node scripts/patch-android.js [path/to/index.html]
 */
const fs = require('fs');
const FILE = process.argv[2] || 'index.html';
let html = fs.readFileSync(FILE, 'utf8');

// FIX 1: Neutralise connectOptionalBackend()
// This function injects https://cdn.jsdelivr.net/npm/@supabase/supabase-js
// Android WebView stalls the network request indefinitely in offline mode,
// blocking JS init before DOMContentLoaded touch listeners are registered.
const COB_RE = /function connectOptionalBackend\(\)\s*\{[\s\S]*?\n\s*\}/;
const COB_STUB = [
  'function connectOptionalBackend() {',
  '            /* [OFFLINE] CDN removed - resolves immediately with null */',
  '            return Promise.resolve(null);',
  '        }'
].join('\n');

if (COB_RE.test(html)) {
  html = html.replace(COB_RE, COB_STUB);
  console.log('[patch-android] connectOptionalBackend() neutralised OK');
} else {
  console.warn('[patch-android] pattern not found - injecting override before DOMContentLoaded');
  html = html.replace(
    "document.addEventListener('DOMContentLoaded'",
    "function connectOptionalBackend(){return Promise.resolve(null);}\n"
    + "        document.addEventListener('DOMContentLoaded'"
  );
}

// FIX 2: Inject Android WebView hardening after <body>
// - touchstart listener (fires on first contact; more reliable than touchend on Android)
// - window.onerror / unhandledrejection for logcat diagnostics
// - pointer-events: auto safety on the welcome overlay
const HARDENING = [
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
  console.log('[patch-android] hardening injected after <body>');
} else {
  html = html.replace('</body>', HARDENING + '\n</body>');
  console.log('[patch-android] hardening injected before </body>');
}

fs.writeFileSync(FILE, html, 'utf8');

// Verify
const v = fs.readFileSync(FILE, 'utf8');
const checks = [
  ['connectOptionalBackend neutralised', v.includes('return Promise.resolve(null)')],
  ['jsdelivr CDN gone', !v.includes('cdn.jsdelivr.net') || !v.includes('supabase-js')],
  ['Android patch present', v.includes('android-webview-patch')],
  ['touchstart present', v.includes('addEventListener("touchstart')],
];
let ok = true;
checks.forEach(function ([n, p]) {
  console.log((p ? '[OK  ] ' : '[FAIL] ') + n);
  if (!p) ok = false;
});
if (!ok) { console.error('[patch-android] FATAL: patches incomplete'); process.exit(1); }
console.log('[patch-android] All checks passed. File ready: ' + FILE);
