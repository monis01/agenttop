// Tests for hiding sessions from the list and bringing them back.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HiddenEntry, HiddenSessions } from '../src/model/hidden';
import type { Session, SessionState } from '../src/model/types';

// Stand-in for VS Code's per-user storage.
function memory() {
  const data: Record<string, unknown> = {};
  return {
    data,
    get: (k: string) => data[k] as Record<string, HiddenEntry> | undefined,
    update: (k: string, v: Record<string, HiddenEntry>) => (data[k] = v),
  };
}
const session = (id: string, state: SessionState = 'done', prompts = 1): Session => ({
  agent: 'claude',
  sessionId: id,
  state,
  cwd: '/proj',
  updatedAt: 0,
  prompts: Array.from({ length: prompts }, (_, i) => ({ text: `p${i}` })),
});
const ids = (list: Session[]) => list.map((s) => s.sessionId);

test('a hidden session leaves the list', () => {
  const h = new HiddenSessions(memory());
  h.hide(session('a'));
  const { visible, hidden } = h.split([session('a'), session('b')]);
  assert.deepEqual(ids(visible), ['b']);
  assert.deepEqual(ids(hidden), ['a']);
});

test('it comes back when it needs you', () => {
  const h = new HiddenSessions(memory());
  h.hide(session('a'));
  assert.deepEqual(ids(h.split([session('a', 'needsYou')]).visible), ['a']);
  // ...and stays back afterwards
  assert.deepEqual(ids(h.split([session('a', 'done')]).visible), ['a']);
});

test('it comes back when you send it a new prompt', () => {
  const h = new HiddenSessions(memory());
  h.hide(session('a', 'done', 2));
  assert.deepEqual(ids(h.split([session('a', 'working', 2)]).hidden), ['a'], 'running alone does not unhide');
  assert.deepEqual(ids(h.split([session('a', 'working', 3)]).visible), ['a']);
});

test('"Show Hidden Sessions" brings chosen ones back', () => {
  const h = new HiddenSessions(memory());
  h.hide(session('a'));
  h.hide(session('b'));
  h.show(['a']);
  const { visible, hidden } = h.split([session('a'), session('b')]);
  assert.deepEqual(ids(visible), ['a']);
  assert.deepEqual(ids(hidden), ['b']);
});

test('closed chats are forgotten, so the hidden list does not grow forever', () => {
  const store = memory();
  const h = new HiddenSessions(store);
  h.hide(session('a'));
  h.hide(session('gone'));
  h.split([session('a')]);
  assert.deepEqual(Object.keys(store.data['agenttop.hiddenSessions'] as object), ['a']);
});

test('hidden choices are kept in storage (they survive a restart)', () => {
  const store = memory();
  new HiddenSessions(store).hide(session('a'));
  const afterRestart = new HiddenSessions(store);
  assert.deepEqual(ids(afterRestart.split([session('a')]).hidden), ['a']);
});
