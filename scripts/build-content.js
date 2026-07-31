/**
 * Bundle content script into a single file so it runs without ES modules
 * (fixes "Cannot use import statement outside a module" in WebView/list pages).
 */
const esbuild = require('esbuild');
const path = require('path');

const root = path.join(__dirname, '..');

esbuild
  .build({
    entryPoints: [path.join(root, 'content.js')],
    bundle: true,
    format: 'iife',
    outfile: path.join(root, 'content.bundle.js'),
    platform: 'browser',
    target: ['chrome90'],
    minify: false,
    sourcemap: true,
    logLevel: 'info',
  })
  .then(() => console.log('content.bundle.js written'))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
