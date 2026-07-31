/**
 * Copies source files that dist needs so loading the extension from dist uses latest code.
 * Run as part of build so dist/background.js and dist/icons stay in sync with root.
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const iconsSrc = path.join(root, 'icons');
const iconsDest = path.join(dist, 'icons');

const filesToCopy = ['background.js'];

if (!fs.existsSync(dist)) {
  fs.mkdirSync(dist, { recursive: true });
}

for (const file of filesToCopy) {
  const src = path.join(root, file);
  const dest = path.join(dist, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    console.log('Copied', file, '-> dist/');
  }
}

// Copy icons (including preset PNGs for action icon)
if (fs.existsSync(iconsSrc)) {
  if (!fs.existsSync(iconsDest)) fs.mkdirSync(iconsDest, { recursive: true });
  const list = fs.readdirSync(iconsSrc);
  for (const name of list) {
    const src = path.join(iconsSrc, name);
    if (fs.statSync(src).isFile()) {
      fs.copyFileSync(src, path.join(iconsDest, name));
    }
  }
  console.log('Copied icons -> dist/icons/');
}
