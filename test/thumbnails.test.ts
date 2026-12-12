// Tests for image preview sizes: reading an image's size from its header,
// and fitting it into the hover card.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fitSize, imagesToLoad, imageSize, MAX_TILES } from '../src/ui/thumbnails';

// Minimal file headers with a given size, one per format.
function png(w: number, h: number): Buffer {
  const b = Buffer.alloc(24);
  b.writeUInt32BE(0x89504e47, 0);
  b.writeUInt32BE(0x0d0a1a0a, 4);
  b.writeUInt32BE(13, 8);
  b.write('IHDR', 12, 'ascii');
  b.writeUInt32BE(w, 16);
  b.writeUInt32BE(h, 20);
  return b;
}
function gif(w: number, h: number): Buffer {
  const b = Buffer.alloc(10);
  b.write('GIF89a', 0, 'ascii');
  b.writeUInt16LE(w, 6);
  b.writeUInt16LE(h, 8);
  return b;
}
function jpeg(w: number, h: number): Buffer {
  // SOI, an APP0 segment to skip, then a SOF0 frame with the size
  const app0 = Buffer.from([0xff, 0xe0, 0x00, 0x04, 0x00, 0x00]);
  const sof = Buffer.alloc(11);
  sof.writeUInt16BE(0xffc0, 0);
  sof.writeUInt16BE(9, 2);
  sof[4] = 8;
  sof.writeUInt16BE(h, 5);
  sof.writeUInt16BE(w, 7);
  return Buffer.concat([Buffer.from([0xff, 0xd8]), app0, sof]);
}
function webpVP8X(w: number, h: number): Buffer {
  const b = Buffer.alloc(30);
  b.write('RIFF', 0, 'ascii');
  b.write('WEBP', 8, 'ascii');
  b.write('VP8X', 12, 'ascii');
  b.writeUIntLE(w - 1, 24, 3);
  b.writeUIntLE(h - 1, 27, 3);
  return b;
}

test('reads the size of PNG, GIF, JPEG and WebP images', () => {
  assert.deepEqual(imageSize(png(1920, 1080)), { width: 1920, height: 1080 });
  assert.deepEqual(imageSize(gif(320, 200)), { width: 320, height: 200 });
  assert.deepEqual(imageSize(jpeg(800, 600)), { width: 800, height: 600 });
  assert.deepEqual(imageSize(webpVP8X(1000, 500)), { width: 1000, height: 500 });
});

test('unknown or broken files have no size', () => {
  assert.equal(imageSize(Buffer.from('not an image at all')), undefined);
  assert.equal(imageSize(Buffer.alloc(0)), undefined);
  assert.equal(imageSize(png(10, 10).subarray(0, 12)), undefined);
});

test('a single image fits a larger box and keeps its shape', () => {
  assert.deepEqual(fitSize({ width: 1920, height: 1080 }, 1), { width: 260, height: 146 });
  assert.deepEqual(fitSize({ width: 600, height: 1200 }, 1), { width: 90, height: 180 });
});

test('several images fit small boxes', () => {
  assert.deepEqual(fitSize({ width: 1920, height: 1080 }, 3), { width: 110, height: 62 });
});

test('small images are never enlarged', () => {
  assert.deepEqual(fitSize({ width: 40, height: 30 }, 1), { width: 40, height: 30 });
});

test('unknown sizes get the whole box', () => {
  assert.deepEqual(fitSize(undefined, 1), { width: 260, height: 180 });
  assert.deepEqual(fitSize({ width: 0, height: 0 }, 2), { width: 110, height: 80 });
});

test(`loads every image up to ${MAX_TILES}, otherwise one fewer plus "+N more"`, () => {
  assert.equal(imagesToLoad(1), 1);
  assert.equal(imagesToLoad(MAX_TILES), MAX_TILES);
  assert.equal(imagesToLoad(MAX_TILES + 1), MAX_TILES - 1);
  assert.equal(imagesToLoad(40), MAX_TILES - 1);
});
