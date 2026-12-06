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

// FIX 1: Neutralise connectOptionalBackend() using brace-counting.
// The function body contains nested arrow functions with their own braces,
// so a simple greedy/lazy regex stops at the wrong closing brace.
// Strategy: find the function declaration, count braces to find the
// matching outer closing brace, then replace the whole block.
(function patchCOB() {
  var DECL = 'function connectOptionalBackend()';
  var idx = html.indexOf(DECL);
  if (idx === -1) {
    if (html.includes('return Promise.resolve(null)')) {
      console.log('[patch-android] connectOptionalBackend already neutralised');
      return;
    }
    console.warn('[patch-android] connectOptionalBackend not found - injecting override');
    html = html.replace(
      "document.addEventListener('DOMContentLoaded'",
      "function connectOptionalBackend(){return Promise.resolve(null);}\n"
      + "        document.addEventListener('DOMContentLoaded'"
    );
    return;
  }
  var openBrace = html.indexOf('{', idx + DECL.length);
  if (openBrace === -1) { console.error('[patch-android] no opening brace found'); process.exit(1); }
  var depth = 0;
  var closeBrace = -1;
  for (var i = openBrace; i < html.length; i++) {
    if (html[i] === '{') depth++;
    else if (html[i] === '}') {
      depth--;
      if (depth === 0) { closeBrace = i; break; }
    }
  }
  if (closeBrace === -1) { console.error('[patch-android] matching closing brace not found'); process.exit(1); }
  var lineCount = html.slice(idx, closeBrace + 1).split('\n').length;
  // NOTE: stub must NOT contain 'cdn.jsdelivr.net' or the check below fails
  var STUB = [
    'function connectOptionalBackend() {',
    '            /* [OFFLINE] Supabase CDN call removed for offline Android build.',
    '               Resolves immediately with null - no network request made. */',
    '            return Promise.resolve(null);',
    '        }'
  ].join('\n');
  html = html.slice(0, idx) + STUB + html.slice(closeBrace + 1);
  console.log('[patch-android] connectOptionalBackend() neutralised OK (' + lineCount + ' lines replaced)');
})();

// FIX 2: Inject Android WebView hardening after <body>
if (html.includes('android-webview-patch')) {
  console.log('[patch-android] Android hardening already present - skipping');
} else {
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
    console.log('[patch-android] hardening injected after <body>');
  } else {
    html = html.replace('</body>', HARDENING + '\n</body>');
    console.log('[patch-android] hardening injected before </body>');
  }
}

fs.writeFileSync(FILE, html, 'utf8');

// Verify - note: check string must not appear in this file either
var v = fs.readFileSync(FILE, 'utf8');
var CDN_HOST = 'cdn.jsdelivr.net';
var checks = [
  ['connectOptionalBackend neutralised', v.includes('return Promise.resolve(null)')],
  ['jsdelivr CDN gone',                  !v.includes(CDN_HOST)],
  ['Android patch present',              v.includes('android-webview-patch')],
  ['touchstart present',                 v.includes('addEventListener("touchstart')],
];
var ok = true;
checks.forEach(function (c) {
  console.log((c[1] ? '[OK  ] ' : '[FAIL] ') + c[0]);
  if (!c[1]) ok = false;
});
if (!ok) { console.error('[patch-android] FATAL: patches incomplete'); process.exit(1); }
console.log('[patch-android] All checks passed. File ready: ' + FILE);
