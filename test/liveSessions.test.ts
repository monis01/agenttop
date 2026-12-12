// Tests for reading Claude's own list of open chats (~/.claude/sessions).
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { readLiveSessions } from '../src/claude/liveSessions';

let dir: string;
beforeEach(() => (dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agenttop-live-'))));
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

function write(name: string, data: object | string) {
  fs.mkdirSync(path.join(dir, 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'sessions', name), typeof data === 'string' ? data : JSON.stringify(data));
}

// A process id that is guaranteed to no longer be running.
function deadPid(): number {
  return spawnSync(process.execPath, ['-e', '']).pid!;
}

test('returns null when Claude has no sessions folder', () => {
  assert.equal(readLiveSessions(dir), null);
});

test('reads a running chat with its title and busy status', () => {
  write('1.json', {
    pid: process.pid,
    sessionId: 'abc',
    cwd: '/proj',
    startedAt: 1000,
    name: 'Fix login bug',
    nameSource: 'ai',
    status: 'busy',
    statusUpdatedAt: 2000,
    updatedAt: 3000,
    entrypoint: 'claude-vscode',
  });
  assert.deepEqual(readLiveSessions(dir), [
    {
      pid: process.pid,
      sessionId: 'abc',
      cwd: '/proj',
      startedAt: 1000,
      name: 'Fix login bug',
      busy: true,
      statusAt: 2000,
      updatedAt: 3000,
      entrypoint: 'claude-vscode',
    },
  ]);
});

test('"idle" means not busy; unknown statuses are left undefined', () => {
  write('1.json', { pid: process.pid, sessionId: 'a', status: 'idle' });
  write('2.json', { pid: process.pid, sessionId: 'b', status: 'something-new' });
  const byId = Object.fromEntries(readLiveSessions(dir)!.map((s) => [s.sessionId, s]));
  assert.equal(byId.a.busy, false);
  assert.equal(byId.b.busy, undefined);
});

test('auto-made ("derived") names are skipped', () => {
  write('1.json', { pid: process.pid, sessionId: 'a', name: 'monis01-8a', nameSource: 'derived' });
  assert.equal(readLiveSessions(dir)![0].name, undefined);
});

test('chats whose process has ended are treated as closed', () => {
  write('1.json', { pid: deadPid(), sessionId: 'gone' });
  write('2.json', { pid: process.pid, sessionId: 'here' });
  assert.deepEqual(readLiveSessions(dir)!.map((s) => s.sessionId), ['here']);
});

test('broken or unexpected files are skipped', () => {
  write('1.json', '{ half written');
  write('2.json', { sessionId: 'no-pid' });
  write('3.json', { pid: process.pid });
  write('notes.txt', 'not a session');
  write('4.json', { pid: process.pid, sessionId: 'ok' });
  assert.deepEqual(readLiveSessions(dir)!.map((s) => s.sessionId), ['ok']);
});
