/**
 * Copies PNGs from Cursor's screenshot temp dir into docs/images (Windows).
 * Run after browser_take_screenshot with paths like docs/images/foo.png
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const destRoot = path.join(__dirname, '..', 'docs', 'images');

const candidates = [
  process.env.TEMP && path.join(process.env.TEMP, 'cursor', 'screenshots', 'docs', 'images'),
  process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Temp', 'cursor', 'screenshots', 'docs', 'images'),
];

let srcDir = candidates.find((d) => d && fs.existsSync(d));
if (!srcDir) {
  console.error('Cursor screenshot dir not found. Tried:', candidates.filter(Boolean));
  process.exit(1);
}

fs.mkdirSync(destRoot, { recursive: true });
let n = 0;
for (const name of fs.readdirSync(srcDir)) {
  if (!name.endsWith('.png')) continue;
  fs.copyFileSync(path.join(srcDir, name), path.join(destRoot, name));
  n++;
}
console.error(`Copied ${n} PNG(s) from ${srcDir} -> ${destRoot}`);
