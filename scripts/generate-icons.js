/**
 * Generates placeholder PNG icons for the extension (16, 48, 128).
 * Run: npm run generate-icons
 */
const fs = require('fs');
const path = require('path');

const sharp = require('sharp');

const OUT_DIR = path.join(__dirname, '..', 'icons');
const SIZES = [16, 48, 128];

// Neutral blue background fallback
const BG = { r: 66, g: 133, b: 244, alpha: 1 };

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  // Default icons (manifest + toolbar fallback): use message-icon preset if available, else solid blue
  const defaultSvg = path.join(OUT_DIR, 'preset2-light.svg');
  let base;
  if (fs.existsSync(defaultSvg)) {
    base = await sharp(defaultSvg).resize(128, 128).png().toBuffer();
  } else {
    base = await sharp({
      create: {
        width: 128,
        height: 128,
        channels: 4,
        background: BG,
      },
    })
      .png()
      .toBuffer();
  }
  for (const size of SIZES) {
    const outPath = path.join(OUT_DIR, `icon${size}.png`);
    await sharp(base).resize(size, size).png().toFile(outPath);
    console.log('Written', outPath);
  }
  // Dark-mode variant for in-UI headers (popup/options)
  const defaultDark = path.join(OUT_DIR, 'preset2-dark.svg');
  if (fs.existsSync(defaultDark)) {
    const darkBase = await sharp(defaultDark).resize(128, 128).png().toBuffer();
    for (const size of [32, 48]) {
      const outPath = path.join(OUT_DIR, `icon${size}_dm.png`);
      await sharp(darkBase).resize(size, size).png().toFile(outPath);
      console.log('Written', outPath);
    }
  }

  // Preset icons for toolbar/context menu (chrome.action.setIcon needs PNG, not SVG)
  const presetSvgs = [
    { id: 'preset2', path: 'preset2-light.svg' },
    { id: 'preset3', path: 'preset3-light.svg' },
  ];
  for (const { id, path: svgName } of presetSvgs) {
    const svgPath = path.join(OUT_DIR, svgName);
    if (!fs.existsSync(svgPath)) continue;
    for (const size of SIZES) {
      const outPath = path.join(OUT_DIR, `${id}-light-${size}.png`);
      await sharp(svgPath).resize(size, size).png().toFile(outPath);
      console.log('Written', outPath);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
