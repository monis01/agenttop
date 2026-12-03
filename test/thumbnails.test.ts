// Tests for the image thumbnail grid in a prompt's hover card.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { imagesToLoad, thumbnailGrid } from '../src/ui/thumbnails';

const img = 'data:image/png;base64,AAAA';
const svgOf = (src: string) => Buffer.from(src.split(',')[1], 'base64').toString('utf8');
const count = (text: string, needle: string) => text.split(needle).length - 1;

test('loads every image up to 6, otherwise 5 plus a "+N" tile', () => {
  assert.equal(imagesToLoad(1), 1);
  assert.equal(imagesToLoad(6), 6);
  assert.equal(imagesToLoad(7), 5);
  assert.equal(imagesToLoad(40), 5);
});

test('no images → no grid', () => {
  assert.equal(thumbnailGrid([], 0), undefined);
});

test('a single image gets one larger tile', () => {
  const g = thumbnailGrid([img], 1)!;
  assert.deepEqual([g.width, g.height], [240, 150]);
  assert.equal(count(svgOf(g.src), '<image '), 1);
});

test('three images fill one row of small tiles', () => {
  const g = thumbnailGrid([img, img, img], 3)!;
  assert.deepEqual([g.width, g.height], [3 * 110 + 2 * 6, 72]);
});

test('four images wrap to a second row', () => {
  const g = thumbnailGrid([img, img, img, img], 4)!;
  assert.deepEqual([g.width, g.height], [342, 2 * 72 + 6]);
});

test('more than six images: five previews and a "+N" tile', () => {
  const g = thumbnailGrid(Array(imagesToLoad(9)).fill(img), 9)!;
  const svg = svgOf(g.src);
  assert.equal(count(svg, '<image '), 5);
  assert.match(svg, />\+4</);
  assert.deepEqual([g.width, g.height], [342, 150]);
});

test('the grid is a self-contained SVG with a fixed size', () => {
  const g = thumbnailGrid([img], 1)!;
  assert.match(g.src, /^data:image\/svg\+xml;base64,/);
  assert.match(svgOf(g.src), /^<svg [^>]*width="240" height="150"/);
  assert.doesNotMatch(svgOf(g.src), /https?:\/\/(?!www\.w3\.org)/, 'nothing is loaded from the web');
});
