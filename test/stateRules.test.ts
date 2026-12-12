// Tests for which state a session shows, when it turns idle, and ordering.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { LiveSession } from '../src/claude/liveSessions';
import { applyIdle, belongsToThisWindow, decideState, needsYouLongestFirst, sortSessions } from '../src/model/stateRules';
import type { Session } from '../src/model/types';

const live = (extra: Partial<LiveSession> = {}): LiveSession => ({ pid: 1, sessionId: 's', ...extra });
const session = (extra: Partial<Session> = {}): Session => ({
  agent: 'claude',
  sessionId: 's',
  state: 'working',
  cwd: '/proj',
  updatedAt: 0,
  ...extra,
});

// ---------- decideState ----------

test('Claude busy → running, using the time Claude reported', () => {
  assert.deepEqual(decideState(live({ busy: true, statusAt: 50 }), undefined, true), { state: 'working', changedAt: 50 });
});

test('Claude idle with prompts → done; without prompts → idle (a new chat)', () => {
  assert.equal(decideState(live({ busy: false }), undefined, true).state, 'done');
  assert.equal(decideState(live({ busy: false }), undefined, false).state, 'idle');
});

test('"needs you" from hooks wins while Claude is busy', () => {
  const hooked = session({ state: 'needsYou', stateSince: 100 });
  assert.deepEqual(decideState(live({ busy: true, statusAt: 200 }), hooked, true), { state: 'needsYou', changedAt: 100 });
});

test('"needs you" also wins if Claude went idle before it', () => {
  const hooked = session({ state: 'needsYou', stateSince: 100 });
  assert.equal(decideState(live({ busy: false, statusAt: 90 }), hooked, true).state, 'needsYou');
});

test('"needs you" ends when Claude goes idle after it (e.g. permission denied)', () => {
  const hooked = session({ state: 'needsYou', stateSince: 100 });
  assert.deepEqual(decideState(live({ busy: false, statusAt: 150 }), hooked, true), { state: 'done', changedAt: 150 });
});

test('without Claude\'s flag, the hook state is used', () => {
  assert.deepEqual(decideState(live(), session({ state: 'done', stateSince: 7 }), true), { state: 'done', changedAt: 7 });
  assert.equal(decideState(live(), undefined, false).state, 'idle');
});

// ---------- applyIdle ----------

test('done turns idle only after the quiet period', () => {
  const now = 1_000_000;
  const done = session({ state: 'done', stateSince: now - 31 * 60_000 });
  assert.equal(applyIdle(done, now, 30 * 60_000).state, 'idle');
  assert.equal(applyIdle({ ...done, stateSince: now - 29 * 60_000 }, now, 30 * 60_000).state, 'done');
});

test('running and needs you never turn idle', () => {
  const now = 10 * 60 * 60_000;
  for (const state of ['working', 'needsYou'] as const) {
    assert.equal(applyIdle(session({ state, stateSince: 0 }), now, 60_000).state, state);
  }
});

test('applyIdle does not change the session passed in', () => {
  const done = session({ state: 'done', stateSince: 0 });
  applyIdle(done, 10 ** 9, 1);
  assert.equal(done.state, 'done');
});

// ---------- ordering ----------

test('newest session first, idle ones last, ties by id', () => {
  const list = [
    session({ sessionId: 'old', startedAt: 1 }),
    session({ sessionId: 'idle-new', state: 'idle', startedAt: 9 }),
    session({ sessionId: 'new', startedAt: 5 }),
    session({ sessionId: 'b', startedAt: 3 }),
    session({ sessionId: 'a', startedAt: 3 }),
  ];
  assert.deepEqual(sortSessions(list).map((s) => s.sessionId), ['new', 'a', 'b', 'old', 'idle-new']);
});

test('a state change does not move a row (only idle does)', () => {
  const a = session({ sessionId: 'a', startedAt: 2, state: 'working' });
  const b = session({ sessionId: 'b', startedAt: 1, state: 'working' });
  const before = sortSessions([a, b]).map((s) => s.sessionId);
  const after = sortSessions([{ ...a, state: 'done' }, { ...b, state: 'needsYou' }]).map((s) => s.sessionId);
  assert.deepEqual(after, before);
});

test('without a start time, the first prompt time is used', () => {
  const list = [session({ sessionId: 'x', prompts: [{ text: 'hi', at: 1 }] }), session({ sessionId: 'y', prompts: [{ text: 'hi', at: 2 }] })];
  assert.deepEqual(sortSessions(list).map((s) => s.sessionId), ['y', 'x']);
});

test('needs-you list: only waiting sessions, longest waiting first', () => {
  const list = [
    session({ sessionId: 'recent', state: 'needsYou', stateSince: 300 }),
    session({ sessionId: 'running', state: 'working', stateSince: 1 }),
    session({ sessionId: 'oldest', state: 'needsYou', stateSince: 100 }),
  ];
  assert.deepEqual(needsYouLongestFirst(list).map((s) => s.sessionId), ['oldest', 'recent']);
});

// ---------- this window only ----------

test('editor-panel chats: shown only if this window started them', () => {
  const panel = { entrypoint: 'claude-vscode' };
  assert.equal(belongsToThisWindow(panel, true, false), true, 'started here, even in another folder');
  assert.equal(belongsToThisWindow(panel, false, true), false, 'another window, even in the same folder');
});

test('editor-panel chats: folder is used while the process check is running', () => {
  assert.equal(belongsToThisWindow({ entrypoint: 'claude-vscode' }, undefined, true), true);
  assert.equal(belongsToThisWindow({ entrypoint: 'claude-vscode' }, undefined, false), false);
});

test('terminal (CLI) chats and unknown ones: by folder', () => {
  assert.equal(belongsToThisWindow({ entrypoint: 'cli' }, false, true), true);
  assert.equal(belongsToThisWindow({ entrypoint: 'cli' }, true, false), false);
  assert.equal(belongsToThisWindow({}, undefined, true), true);
});
