import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.concat([t, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(crcBuf), 0);
  return Buffer.concat([len, t, data, crc]);
}

function renderIconPng(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const cx = size / 2;
  const cy = size / 2;
  const rOuter = size * 0.36;
  const rInner = size * 0.24;
  const stroke = Math.max(2, size * 0.028);

  for (let y = 0; y < size; y++) {
    const rowOffset = y * (size * 4 + 1);
    raw[rowOffset] = 0; // filter none
    for (let x = 0; x < size; x++) {
      const idx = rowOffset + 1 + x * 4;
      const t = (x + y) / (2 * size);
      // Deep emerald gradient background
      let r = Math.round(15 * (1 - t) + 8 * t);
      let g = Math.round(86 * (1 - t) + 45 * t);
      let b = Math.round(64 * (1 - t) + 34 * t);

      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy);

      // 8-point Islamic star (two rotated squares)
      const sq1 = Math.max(Math.abs(dx), Math.abs(dy));
      const rx = (dx + dy) * Math.SQRT1_2;
      const ry = (dy - dx) * Math.SQRT1_2;
      const sq2 = Math.max(Math.abs(rx), Math.abs(ry));

      const onSq1 = Math.abs(sq1 - rInner) < stroke && sq1 <= rInner + stroke;
      const onSq2 = Math.abs(sq2 - rInner) < stroke && sq2 <= rInner + stroke;
      const onCircle = Math.abs(dist - rOuter * 0.42) < stroke * 0.85;
      const onDot = dist < size * 0.045;
      const onBorder = Math.abs(dist - rOuter * 1.12) < stroke * 0.65;

      if (onSq1 || onSq2 || onCircle || onDot || onBorder) {
        // Antique gold
        r = 228;
        g = 191;
        b = 104;
      }

      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 9 });
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0))
  ]);
}

async function main() {
  await fs.writeFile(path.join(PUBLIC_DIR, 'pwa-192x192.png'), renderIconPng(192));
  await fs.writeFile(path.join(PUBLIC_DIR, 'pwa-512x512.png'), renderIconPng(512));
  console.log('PWA PNG-Icons (192x192 & 512x512) erzeugt.');
}

main();
