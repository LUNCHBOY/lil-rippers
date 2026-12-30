#!/usr/bin/env node
// Pure-Node multi-OS icon builder for Lil Rippers (zero native dependencies).
// Generates steam/build/icon.ico (Windows), steam/build/icon.icns (macOS),
// and steam/build/icon.png (Linux / BrowserWindow).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const steamRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(steamRoot, '..');
const defaultIconsDir = path.join(repoRoot, 'game', 'icons');
const defaultOutDir = path.join(steamRoot, 'build');

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

// Precomputed CRC32 table (ISO 3309 / IEEE 802.3).
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/**
 * Decode a non-interlaced 8-bit RGB or RGBA PNG buffer into raw RGBA pixels.
 */
export function decodePng(buf) {
  if (buf.length < 33 || !buf.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new Error('Invalid PNG signature');
  }
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  const idatChunks = [];

  while (offset + 8 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > buf.length) {
      throw new Error(`Truncated PNG chunk: ${type}`);
    }
    const data = buf.subarray(dataStart, dataEnd);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      const compression = data[10];
      const filterMethod = data[11];
      interlace = data[12];
      if (bitDepth !== 8) throw new Error(`Unsupported PNG bit depth: ${bitDepth} (expected 8)`);
      if (colorType !== 6 && colorType !== 2) {
        throw new Error(`Unsupported PNG color type: ${colorType} (expected 2 RGB or 6 RGBA)`);
      }
      if (compression !== 0 || filterMethod !== 0) {
        throw new Error(`Unsupported PNG compression/filter method: ${compression}/${filterMethod}`);
      }
      if (interlace !== 0) {
        throw new Error('Interlaced PNG is not supported');
      }
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset = dataEnd + 4;
  }

  if (!width || !height || !idatChunks.length) {
    throw new Error('Malformed PNG: missing IHDR or IDAT');
  }

  const bpp = colorType === 6 ? 4 : 3;
  const stride = width * bpp;
  const inflated = zlib.inflateSync(Buffer.concat(idatChunks));
  const expected = height * (stride + 1);
  if (inflated.length < expected) {
    throw new Error(`Inflated PNG data too short: ${inflated.length} < ${expected}`);
  }

  const raw = new Uint8Array(height * stride);
  for (let y = 0; y < height; y++) {
    const filter = inflated[y * (stride + 1)];
    const srcOff = y * (stride + 1) + 1;
    const dstOff = y * stride;
    const prevOff = (y - 1) * stride;
    for (let x = 0; x < stride; x++) {
      const byte = inflated[srcOff + x];
      const a = x >= bpp ? raw[dstOff + x - bpp] : 0;
      const b = y > 0 ? raw[prevOff + x] : 0;
      const c = x >= bpp && y > 0 ? raw[prevOff + x - bpp] : 0;
      let val;
      if (filter === 0) val = byte;
      else if (filter === 1) val = (byte + a) & 0xff;
      else if (filter === 2) val = (byte + b) & 0xff;
      else if (filter === 3) val = (byte + ((a + b) >>> 1)) & 0xff;
      else if (filter === 4) val = (byte + paethPredictor(a, b, c)) & 0xff;
      else throw new Error(`Unsupported PNG scanline filter: ${filter}`);
      raw[dstOff + x] = val;
    }
  }

  if (bpp === 4) {
    return { width, height, rgba: raw };
  }

  const rgba = new Uint8Array(width * height * 4);
  for (let i = 0, j = 0; i < raw.length; i += 3, j += 4) {
    rgba[j] = raw[i];
    rgba[j + 1] = raw[i + 1];
    rgba[j + 2] = raw[i + 2];
    rgba[j + 3] = 255;
  }
  return { width, height, rgba };
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.allocUnsafe(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.allocUnsafe(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, crcInput, crcBuf]);
}

/**
 * Encode raw 8-bit RGBA pixels to a PNG Buffer.
 */
export function encodePng(width, height, rgba) {
  const ihdr = Buffer.allocUnsafe(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; // deflate
  ihdr[11] = 0; // adaptive filtering
  ihdr[12] = 0; // non-interlaced

  const stride = width * 4;
  const scanlines = Buffer.allocUnsafe(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    const dstOff = y * (stride + 1);
    const srcOff = y * stride;
    scanlines[dstOff] = 0; // filter type 0 (None)
    scanlines.set(rgba.subarray(srcOff, srcOff + stride), dstOff + 1);
  }

  const idat = zlib.deflateSync(scanlines, { level: 9 });
  return Buffer.concat([
    PNG_SIGNATURE,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

/**
 * Resize an RGBA image using premultiplied-alpha area averaging (downscale)
 * or bilinear filtering (upscale).
 */
export function resizeRgba(src, dstWidth, dstHeight) {
  const { width: sw, height: sh, rgba } = src;
  if (sw === dstWidth && sh === dstHeight) {
    return { width: sw, height: sh, rgba: new Uint8Array(rgba) };
  }

  const out = new Uint8Array(dstWidth * dstHeight * 4);
  const scaleX = sw / dstWidth;
  const scaleY = sh / dstHeight;

  if (scaleX >= 1 && scaleY >= 1) {
    // Area (box) filter with fractional edge weights in premultiplied alpha space.
    for (let dy = 0; dy < dstHeight; dy++) {
      const y0 = dy * scaleY;
      const y1 = (dy + 1) * scaleY;
      const iy0 = Math.floor(y0);
      const iy1 = Math.min(sh - 1, Math.ceil(y1) - 1);

      for (let dx = 0; dx < dstWidth; dx++) {
        const x0 = dx * scaleX;
        const x1 = (dx + 1) * scaleX;
        const ix0 = Math.floor(x0);
        const ix1 = Math.min(sw - 1, Math.ceil(x1) - 1);

        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let aSum = 0;
        let wSum = 0;

        for (let sy = iy0; sy <= iy1; sy++) {
          const wy = Math.min(y1, sy + 1) - Math.max(y0, sy);
          if (wy <= 0) continue;
          const rowOff = sy * sw;
          for (let sx = ix0; sx <= ix1; sx++) {
            const wx = Math.min(x1, sx + 1) - Math.max(x0, sx);
            if (wx <= 0) continue;
            const weight = wx * wy;
            const idx = (rowOff + sx) * 4;
            const a = rgba[idx + 3] / 255;
            rSum += rgba[idx] * a * weight;
            gSum += rgba[idx + 1] * a * weight;
            bSum += rgba[idx + 2] * a * weight;
            aSum += a * weight;
            wSum += weight;
          }
        }

        const di = (dy * dstWidth + dx) * 4;
        if (aSum > 0 && wSum > 0) {
          out[di] = Math.round(Math.min(255, rSum / aSum));
          out[di + 1] = Math.round(Math.min(255, gSum / aSum));
          out[di + 2] = Math.round(Math.min(255, bSum / aSum));
          out[di + 3] = Math.round(Math.min(255, (aSum / wSum) * 255));
        }
      }
    }
    return { width: dstWidth, height: dstHeight, rgba: out };
  }

  // Bilinear interpolation in premultiplied alpha space.
  for (let dy = 0; dy < dstHeight; dy++) {
    const sy = ((dy + 0.5) * scaleY) - 0.5;
    const y0 = Math.max(0, Math.min(sh - 1, Math.floor(sy)));
    const y1 = Math.max(0, Math.min(sh - 1, y0 + 1));
    const fy = Math.max(0, Math.min(1, sy - y0));

    for (let dx = 0; dx < dstWidth; dx++) {
      const sx = ((dx + 0.5) * scaleX) - 0.5;
      const x0 = Math.max(0, Math.min(sw - 1, Math.floor(sx)));
      const x1 = Math.max(0, Math.min(sw - 1, x0 + 1));
      const fx = Math.max(0, Math.min(1, sx - x0));

      const w00 = (1 - fx) * (1 - fy);
      const w10 = fx * (1 - fy);
      const w01 = (1 - fx) * fy;
      const w11 = fx * fy;

      const i00 = (y0 * sw + x0) * 4;
      const i10 = (y0 * sw + x1) * 4;
      const i01 = (y1 * sw + x0) * 4;
      const i11 = (y1 * sw + x1) * 4;

      const a00 = rgba[i00 + 3] / 255;
      const a10 = rgba[i10 + 3] / 255;
      const a01 = rgba[i01 + 3] / 255;
      const a11 = rgba[i11 + 3] / 255;

      const a = a00 * w00 + a10 * w10 + a01 * w01 + a11 * w11;
      const di = (dy * dstWidth + dx) * 4;
      if (a > 0) {
        const r = (rgba[i00] * a00 * w00 + rgba[i10] * a10 * w10 + rgba[i01] * a01 * w01 + rgba[i11] * a11 * w11) / a;
        const g = (rgba[i00 + 1] * a00 * w00 + rgba[i10 + 1] * a10 * w10 + rgba[i01 + 1] * a01 * w01 + rgba[i11 + 1] * a11 * w11) / a;
        const b = (rgba[i00 + 2] * a00 * w00 + rgba[i10 + 2] * a10 * w10 + rgba[i01 + 2] * a01 * w01 + rgba[i11 + 2] * a11 * w11) / a;
        out[di] = Math.round(Math.min(255, r));
        out[di + 1] = Math.round(Math.min(255, g));
        out[di + 2] = Math.round(Math.min(255, b));
        out[di + 3] = Math.round(Math.min(255, a * 255));
      }
    }
  }
  return { width: dstWidth, height: dstHeight, rgba: out };
}

/**
 * Build a Windows ICO buffer embedding PNG frames.
 */
export function buildIco(frames) {
  const headerSize = 6;
  const dirEntrySize = 16;
  const header = Buffer.alloc(headerSize + frames.length * dirEntrySize);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: 1 = icon
  header.writeUInt16LE(frames.length, 4);

  let dataOffset = header.length;
  for (let i = 0; i < frames.length; i++) {
    const { size, png } = frames[i];
    const entryOff = headerSize + i * dirEntrySize;
    header[entryOff] = size >= 256 ? 0 : size; // width (0 means 256)
    header[entryOff + 1] = size >= 256 ? 0 : size; // height (0 means 256)
    header[entryOff + 2] = 0; // palette colors
    header[entryOff + 3] = 0; // reserved
    header.writeUInt16LE(1, entryOff + 4); // color planes
    header.writeUInt16LE(32, entryOff + 6); // bits per pixel
    header.writeUInt32LE(png.length, entryOff + 8);
    header.writeUInt32LE(dataOffset, entryOff + 12);
    dataOffset += png.length;
  }

  return Buffer.concat([header, ...frames.map((f) => f.png)]);
}

/**
 * Build an Apple ICNS buffer containing PNG OSType blocks.
 */
export function buildIcns(entries) {
  const blocks = entries.map(({ type, png }) => {
    const blkHeader = Buffer.alloc(8);
    blkHeader.write(type, 0, 4, 'ascii');
    blkHeader.writeUInt32BE(8 + png.length, 4);
    return Buffer.concat([blkHeader, png]);
  });
  const totalSize = 8 + blocks.reduce((acc, b) => acc + b.length, 0);
  const icnsHeader = Buffer.alloc(8);
  icnsHeader.write('icns', 0, 4, 'ascii');
  icnsHeader.writeUInt32BE(totalSize, 4);
  return Buffer.concat([icnsHeader, ...blocks]);
}

function pickSource(sources, targetSize) {
  // Prefer the smallest source that is at least targetSize to minimize aliasing.
  const largerOrEqual = sources
    .filter((s) => s.width >= targetSize && s.height >= targetSize)
    .sort((a, b) => a.width - b.width);
  if (largerOrEqual.length) return largerOrEqual[0];
  return sources.sort((a, b) => b.width - a.width)[0];
}

export function buildIcons({ iconsDir = defaultIconsDir, outDir = defaultOutDir } = {}) {
  const sourceNames = ['512.png', '192.png', '180.png'];
  const sources = [];
  for (const name of sourceNames) {
    const full = path.join(iconsDir, name);
    if (!fs.existsSync(full)) continue;
    const raw = fs.readFileSync(full);
    sources.push({ name, raw, ...decodePng(raw) });
  }
  if (!sources.length) {
    throw new Error(`No source PNG icons found in ${iconsDir}`);
  }

  const pngCache = new Map();
  const renderPng = (size) => {
    if (pngCache.has(size)) return pngCache.get(size);
    const src = pickSource(sources, size);
    const png =
      src.width === size && src.height === size
        ? src.raw
        : encodePng(size, size, resizeRgba(src, size, size).rgba);
    pngCache.set(size, png);
    return png;
  };

  fs.mkdirSync(outDir, { recursive: true });

  // Windows ICO: 16, 32, 48, 64, 128, 256 PNG frames.
  const icoSizes = [16, 32, 48, 64, 128, 256];
  const icoBuf = buildIco(icoSizes.map((size) => ({ size, png: renderPng(size) })));
  const icoPath = path.join(outDir, 'icon.ico');
  fs.writeFileSync(icoPath, icoBuf);

  // Apple ICNS: exact OSType sizes per Apple spec.
  // ic11 = 32x32 (16x16@2x), ic12 = 64x64 (32x32@2x),
  // ic07 = 128x128, ic08 = 256x256, ic13 = 256x256 (128x128@2x),
  // ic09 = 512x512, ic14 = 512x512 (256x256@2x).
  const icnsSpecs = [
    { type: 'ic11', size: 32 },
    { type: 'ic12', size: 64 },
    { type: 'ic07', size: 128 },
    { type: 'ic08', size: 256 },
    { type: 'ic13', size: 256 },
    { type: 'ic09', size: 512 },
    { type: 'ic14', size: 512 },
  ];
  const icnsBuf = buildIcns(icnsSpecs.map(({ type, size }) => ({ type, png: renderPng(size) })));
  const icnsPath = path.join(outDir, 'icon.icns');
  fs.writeFileSync(icnsPath, icnsBuf);

  // Linux AppImage & BrowserWindow PNG: 512x512.
  const pngBuf = renderPng(512);
  const pngPath = path.join(outDir, 'icon.png');
  fs.writeFileSync(pngPath, pngBuf);

  return {
    icoPath,
    icnsPath,
    pngPath,
    icoBytes: icoBuf.length,
    icnsBytes: icnsBuf.length,
    pngBytes: pngBuf.length,
    icoSizes,
    icnsTypes: icnsSpecs.map((s) => `${s.type}:${s.size}`),
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const result = buildIcons();
  console.log(`Built icons in ${path.dirname(result.pngPath)}:`);
  console.log(`  icon.ico  ${result.icoBytes} bytes (${result.icoSizes.join(', ')})`);
  console.log(`  icon.icns ${result.icnsBytes} bytes (${result.icnsTypes.join(', ')})`);
  console.log(`  icon.png  ${result.pngBytes} bytes (512x512)`);
}
