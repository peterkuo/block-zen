// Procedural MUJI wooden 3x3 grid icon generator (zero external dependencies).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function roundedRect(x, y, rx, ry, rw, rh, rad) {
  const cx = Math.max(rx + rad, Math.min(x, rx + rw - rad));
  const cy = Math.max(ry + rad, Math.min(y, ry + rh - rad));
  const dx = x - cx;
  const dy = y - cy;
  return (dx * dx + dy * dy) <= rad * rad;
}

// 3x3 wood block pattern representing Block Zen
const GRID = [
  [0x8c6d53, 0xd4b486, 0x000000],
  [0x899d83, 0xc28e6e, 0xd4b486],
  [0xe7dfd0, 0x8c6d53, 0x6b5338]
];

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const pad = n * 0.16;
  const framePad = pad - n * 0.035;
  const boardSize = n - pad * 2;
  const gap = n * 0.025;
  const cell = (boardSize - gap * 2) / 3;
  const cellRad = cell * 0.18;
  const frameRad = n * 0.08;

  for (let y = 0; y < n; y++) {
    const rowStart = y * (n * 3 + 1) + 1;
    for (let x = 0; x < n; x++) {
      let color = 0xf3efe6; // warm washi background
      if (roundedRect(x + 0.5, y + 0.5, framePad, framePad, n - framePad * 2, n - framePad * 2, frameRad)) {
        color = 0xe3dbcc; // subtle hinoki frame
      }
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const tx = pad + c * (cell + gap);
          const ty = pad + r * (cell + gap);
          if (roundedRect(x + 0.5, y + 0.5, tx, ty, cell, cell, cellRad)) {
            const tile = GRID[r][c];
            if (tile === 0) {
              color = 0xefe9dc;
            } else {
              // Subtle top highlight for tactile wood block feel
              color = (y + 0.5 - ty) < cell * 0.12 ? 0xe6d4b9 : tile;
            }
          }
        }
      }
      data.writeUIntBE(color, rowStart + x * 3, 3);
    }
  }

  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync(`icons/app-${n}.png`, png);
}
console.log('Generated block-zen icons (180, 192, 512)');
