// Sizes for the image previews in a prompt's hover card. Pure functions,
// tested in test/thumbnails.test.ts.
//
// Why sizes matter: a hover card measures itself before images finish
// loading. If it doesn't know an image's size, the image spills over the text.
// So we read each image's real size from its file header and give the card
// exact width/height values.

export const MAX_TILES = 6;
const SMALL = { w: 110, h: 80 };  // box for each preview when there are several
const SINGLE = { w: 260, h: 180 }; // box for a single image

// How many images to load for a prompt with `total` images. Above the limit,
// one slot is left for a "+N more" note.
export function imagesToLoad(total: number): number {
  return total <= MAX_TILES ? total : MAX_TILES - 1;
}

// Width and height from the first bytes of a PNG, JPEG, GIF or WebP file.
export function imageSize(buf: Buffer): { width: number; height: number } | undefined {
  try {
    // PNG: "\x89PNG", size in the IHDR chunk
    if (buf.length >= 24 && buf.readUInt32BE(0) === 0x89504e47) {
      return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
    }
    // GIF: "GIF8", little-endian size
    if (buf.length >= 10 && buf.toString('ascii', 0, 4) === 'GIF8') {
      return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
    }
    // WebP: "RIFF....WEBP" with a VP8 / VP8L / VP8X chunk
    if (buf.length >= 30 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
      const chunk = buf.toString('ascii', 12, 16);
      if (chunk === 'VP8X') return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
      if (chunk === 'VP8L') {
        const b = buf.readUInt32LE(21);
        return { width: 1 + (b & 0x3fff), height: 1 + ((b >> 14) & 0x3fff) };
      }
      if (chunk === 'VP8 ') return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
    }
    // JPEG: walk the segments until a "start of frame" marker
    if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
      let i = 2;
      while (i + 9 < buf.length) {
        if (buf[i] !== 0xff) return undefined;
        const marker = buf[i + 1];
        const len = buf.readUInt16BE(i + 2);
        const isFrame = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
        if (isFrame) return { width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5) };
        i += 2 + len;
      }
    }
  } catch {
    // truncated or odd file: fall through
  }
  return undefined;
}

// Display size for one preview: fits inside its box, keeps its shape, never
// enlarges small images. Unknown sizes get the box itself.
export function fitSize(
  size: { width: number; height: number } | undefined,
  count: number,
): { width: number; height: number } {
  const box = count === 1 ? SINGLE : SMALL;
  if (!size || size.width <= 0 || size.height <= 0) return { width: box.w, height: box.h };
  const scale = Math.min(box.w / size.width, box.h / size.height, 1);
  return { width: Math.max(1, Math.round(size.width * scale)), height: Math.max(1, Math.round(size.height * scale)) };
}
