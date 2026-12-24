// Генерация PNG-иконок PWA из SVG.
// Использует sharp из корневого node_modules (npm i sharp в корне) либо из локального.
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const pub = join(here, '..', 'public');
const svg = readFileSync(join(pub, 'favicon.svg'));

let sharp;
try {
  ({ default: sharp } = await import('sharp'));
} catch {
  ({ default: sharp } = await import('../../node_modules/sharp/lib/index.js'));
}

mkdirSync(join(pub, 'icons'), { recursive: true });

const targets = [
  ['icon-192.png', 192, false],
  ['icon-512.png', 512, false],
  ['icon-maskable-512.png', 512, true],
  ['apple-touch-icon.png', 180, false],
];

for (const [name, size, maskable] of targets) {
  let img = sharp(svg, { density: 300 }).resize(size, size);
  if (maskable) {
    // maskable: фон на весь квадрат без скруглений, контент в safe-зоне
    const pad = Math.round(size * 0.14);
    const inner = await sharp(svg, { density: 300 }).resize(size - pad * 2, size - pad * 2).png().toBuffer();
    img = sharp({
      create: { width: size, height: size, channels: 4, background: '#7c3aed' },
    }).composite([{ input: inner, top: pad, left: pad }]);
  }
  await img.png().toFile(join(pub, 'icons', name));
  console.log('✓', name);
}