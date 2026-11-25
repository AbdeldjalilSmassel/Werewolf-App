#!/usr/bin/env node
// ---------------------------------------------------------------------------
// Procedural Tileable Paper Texture Generator
//
// Generates small (< 50 KB), seamlessly tileable 256x256 PNG textures for
// The Illuminated Storybook using pure Node.js (zero external dependencies):
//   - assets/textures/parchment-day.png   (warm cream parchment grain)
//   - assets/textures/indigo-night.png    (deep indigo linen night paper)
//
// Re-run anytime to regenerate or tune texture warmth/grain:
//   node scripts/generate-textures.mjs
// ---------------------------------------------------------------------------

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const WIDTH = 256;
const HEIGHT = 256;

// Deterministic 32-bit hash for reproducible toroidal noise
function hash2D(ix, iy, seed) {
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  h = (h ^ (h >>> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function smoothstep(t) {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Seamlessly periodic 2D value noise over [0, periodX) x [0, periodY)
function periodicNoise(x, y, periodX, periodY, seed) {
  const fx = (x / WIDTH) * periodX;
  const fy = (y / HEIGHT) * periodY;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = smoothstep(fx - x0);
  const ty = smoothstep(fy - y0);

  const ix0 = ((x0 % periodX) + periodX) % periodX;
  const iy0 = ((y0 % periodY) + periodY) % periodY;
  const ix1 = (ix0 + 1) % periodX;
  const iy1 = (iy0 + 1) % periodY;

  const v00 = hash2D(ix0, iy0, seed);
  const v10 = hash2D(ix1, iy0, seed);
  const v01 = hash2D(ix0, iy1, seed);
  const v11 = hash2D(ix1, iy1, seed);

  return lerp(lerp(v00, v10, tx), lerp(v01, v11, tx), ty);
}

function clampByte(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

// Minimal pure-JS PNG encoder (24-bit RGB with Sub row filter for tight compression)
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePngRgb(width, height, rgbData) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type: RGB
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const stride = width * 3;
  const raw = Buffer.alloc((stride + 1) * height);

  for (let y = 0; y < height; y++) {
    const rowOut = y * (stride + 1);
    const rowIn = y * stride;
    raw[rowOut] = 1; // Sub filter
    for (let x = 0; x < stride; x++) {
      const left = x >= 3 ? rgbData[rowIn + x - 3] : 0;
      raw[rowOut + 1 + x] = (rgbData[rowIn + x] - left) & 0xff;
    }
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", compressed),
    makeChunk("IEND", Buffer.alloc(0)),
  ]);
}

function generateParchmentDay() {
  // Base warm cream parchment: #F4EAD5 -> RGB(244, 234, 213)
  const buf = Buffer.alloc(WIDTH * HEIGHT * 3);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const broad = periodicNoise(x, y, 4, 4, 11) - 0.5;
      const mid = periodicNoise(x, y, 12, 12, 23) - 0.5;
      const fiberH = periodicNoise(x, y, 6, 32, 37) - 0.5;
      const fiberV = periodicNoise(x, y, 28, 8, 53) - 0.5;
      const fine = periodicNoise(x, y, 48, 48, 71) - 0.5;

      // Subtle warm parchment clouding + delicate handmade laid-paper fibers
      let delta = broad * 11 + mid * 7 + fiberH * 4.5 + fiberV * 2.5 + fine * 3.5;

      // Occasional tiny warm mineral fleck (never noisy)
      const fleck = hash2D(x, y, 101);
      if (fleck > 0.9965) {
        delta -= 12;
      }

      // Gentle 2-step quantization preserves handmade grain while keeping PNG compact
      const q = Math.round(delta / 2) * 2;
      const idx = (y * WIDTH + x) * 3;
      buf[idx] = clampByte(244 + q * 0.85);
      buf[idx + 1] = clampByte(234 + q * 0.95);
      buf[idx + 2] = clampByte(213 + q * 1.15);
    }
  }
  return encodePngRgb(WIDTH, HEIGHT, buf);
}

function generateIndigoNight() {
  // Base deep storybook indigo: #12182B -> RGB(18, 24, 43)
  const buf = Buffer.alloc(WIDTH * HEIGHT * 3);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const broad = periodicNoise(x, y, 4, 4, 211) - 0.5;
      const mid = periodicNoise(x, y, 12, 12, 227) - 0.5;
      const weaveH = periodicNoise(x, y, 8, 36, 241) - 0.5;
      const weaveV = periodicNoise(x, y, 36, 8, 257) - 0.5;
      const fine = periodicNoise(x, y, 48, 48, 271) - 0.5;

      const delta = broad * 9 + mid * 5.5 + weaveH * 3 + weaveV * 3 + fine * 2.5;
      const q = Math.round(delta / 2) * 2;

      // Very sparse subtle silver-gold starlight dust
      const star = hash2D(x, y, 307);
      const dust = star > 0.9985 ? 14 : 0;

      const idx = (y * WIDTH + x) * 3;
      buf[idx] = clampByte(18 + q * 0.75 + dust * 0.9);
      buf[idx + 1] = clampByte(24 + q * 0.85 + dust * 0.9);
      buf[idx + 2] = clampByte(43 + q * 1.1 + dust * 0.7);
    }
  }
  return encodePngRgb(WIDTH, HEIGHT, buf);
}

const outDir = path.resolve("assets/textures");
fs.mkdirSync(outDir, { recursive: true });

const dayPng = generateParchmentDay();
const nightPng = generateIndigoNight();

const dayPath = path.join(outDir, "parchment-day.png");
const nightPath = path.join(outDir, "indigo-night.png");

fs.writeFileSync(dayPath, dayPng);
fs.writeFileSync(nightPath, nightPng);

console.log(`Generated ${dayPath} (${(dayPng.length / 1024).toFixed(1)} KB)`);
console.log(`Generated ${nightPath} (${(nightPng.length / 1024).toFixed(1)} KB)`);
