import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import { readPromptImages } from '../claude/transcripts';
import { Prompt } from '../model/types';
import { fitSize, imagesToLoad, imageSize } from './thumbnails';

// Image previews for a prompt's hover card.
//
// Why files, not inline data: VS Code cuts hover-card text off at about
// 100,000 characters. A screenshot written inline as base64 is often bigger,
// so the card broke and showed raw "<img src=data…" text. Instead, each image
// is saved once as a file in agenttop's private storage folder (only your user
// account can read it), and the card points at that file. Files older than a
// day are removed when the extension starts.

const DAY_MS = 24 * 60 * 60 * 1000;
const EXT: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp' };

let folder: string | undefined;

// Called once on activation with the extension's private storage folder.
export function initPreviews(storageDir: string): void {
  folder = path.join(storageDir, 'previews');
  try {
    fs.mkdirSync(folder, { recursive: true, mode: 0o700 });
    const now = Date.now();
    for (const name of fs.readdirSync(folder)) {
      const file = path.join(folder, name);
      if (now - fs.statSync(file).mtimeMs > DAY_MS) fs.rmSync(file, { force: true });
    }
  } catch {
    // previews are a nice-to-have; never fail activation over them
  }
}

// Markdown for the previews (one line of images), or "" if there are none.
export function previewMarkdown(prompt: Prompt): string {
  if (!folder || !prompt.images) return '';
  const images = readPromptImages(prompt, imagesToLoad(prompt.images));
  const shown = images.length;
  const parts: string[] = [];
  for (const img of images) {
    try {
      const bytes = Buffer.from(img.data, 'base64');
      // Same image → same file name, so it's only written once.
      const name = `${crypto.createHash('sha1').update(bytes).digest('hex')}.${EXT[img.mediaType] ?? 'png'}`;
      const file = path.join(folder, name);
      if (!fs.existsSync(file)) fs.writeFileSync(file, bytes, { mode: 0o600 });
      const { width, height } = fitSize(imageSize(bytes), shown);
      // VS Code's "|width=,height=" lets the card reserve the exact space.
      parts.push(`![image](${vscode.Uri.file(file).toString()}|width=${width},height=${height})`);
    } catch {
      // skip an image we can't save
    }
  }
  const more = prompt.images - parts.length;
  if (more > 0) parts.push(parts.length ? ` +${more} more` : `${more} image${more > 1 ? 's' : ''} (preview not available)`);
  return parts.join(' ');
}
