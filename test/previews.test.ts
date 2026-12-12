// Tests for image previews in hover cards: images are saved once as small
// private files and the card points at them with exact sizes, so the card's
// text stays small (VS Code cuts hover text off at about 100,000 characters).
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { after, before, test } from 'node:test';
import { readTranscript } from '../src/claude/transcripts';
import { initPreviews, previewMarkdown } from '../src/ui/previews';

let dir: string;
before(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agenttop-previews-'));
  initPreviews(path.join(dir, 'storage'));
});
after(() => fs.rmSync(dir, { recursive: true, force: true }));

// A real (tiny) PNG header: 1600×900.
function pngBase64(seed: number): string {
  const b = Buffer.alloc(32);
  b.writeUInt32BE(0x89504e47, 0);
  b.writeUInt32BE(0x0d0a1a0a, 4);
  b.write('IHDR', 12, 'ascii');
  b.writeUInt32BE(1600, 16);
  b.writeUInt32BE(900, 20);
  b[31] = seed; // make each image different
  return b.toString('base64');
}

function promptWithImages(count: number) {
  const file = path.join(dir, `log-${count}.jsonl`);
  const images = Array.from({ length: count }, (_, i) => ({ type: 'image', source: { type: 'base64', media_type: 'image/png', data: pngBase64(i) } }));
  const line = JSON.stringify({ type: 'user', origin: { kind: 'human' }, message: { content: [{ type: 'text', text: 'look' }, ...images] } });
  fs.writeFileSync(file, line + '\n');
  return readTranscript(file)!.prompts[0];
}

const files = () => fs.readdirSync(path.join(dir, 'storage', 'previews'));

test('one image: saved as a file, shown with its exact size', () => {
  const md = previewMarkdown(promptWithImages(1));
  assert.match(md, /^!\[image\]\(file:\/\/.+\.png\|width=260,height=146\)$/);
  assert.ok(files().length >= 1);
});

test('the card text stays small no matter how big the images are', () => {
  const md = previewMarkdown(promptWithImages(3));
  assert.equal((md.match(/!\[image\]/g) ?? []).length, 3);
  assert.ok(md.length < 2000, `markdown is ${md.length} characters`);
  assert.doesNotMatch(md, /base64/);
});

test('more than six images: five previews and "+N more"', () => {
  const md = previewMarkdown(promptWithImages(9));
  assert.equal((md.match(/!\[image\]/g) ?? []).length, 5);
  assert.match(md, /\+4 more$/);
});

test('the same image is saved only once', () => {
  const before = files().length;
  previewMarkdown(promptWithImages(3));
  assert.equal(files().length, before);
});

test('preview files are private to your user account', { skip: process.platform === 'win32' }, () => {
  const file = path.join(dir, 'storage', 'previews', files()[0]);
  assert.equal(fs.statSync(file).mode & 0o077, 0);
});

test('a prompt without images has no previews', () => {
  assert.equal(previewMarkdown({ text: 'hi' }), '');
});
