// Tests for how times are worded ("needs you · 4m", "yesterday", …).
// The clock is frozen at Thursday 12 November 2026, 3:00 PM local time, so
// results never depend on when the tests run.
import assert from 'node:assert/strict';
import { after, before, mock, test } from 'node:test';
import type { Session } from '../src/model/types';
import { ago, compactNumber, duration, rowTime, stamp, stateTime } from '../src/ui/format';

const NOW = new Date(2026, 10, 12, 15, 0).getTime();
const MIN = 60_000;
const HOUR = 60 * MIN;

before(() => mock.timers.enable({ apis: ['Date'], now: NOW }));
after(() => mock.timers.reset());

const session = (extra: Partial<Session>): Session => ({ agent: 'claude', sessionId: 's', state: 'working', cwd: '/', updatedAt: NOW, ...extra });

test('durations', () => {
  assert.equal(duration(30_000), '<1m');
  assert.equal(duration(4 * MIN), '4m');
  assert.equal(duration(59 * MIN), '59m');
  assert.equal(duration(HOUR), '1h');
  assert.equal(duration(HOUR + 5 * MIN), '1h 5m');
});

test('"ago": recent, today, yesterday, older, other year', () => {
  assert.equal(ago(NOW - 20_000), 'just now');
  assert.equal(ago(NOW - 12 * MIN), '12m ago');
  assert.equal(ago(NOW - 3 * HOUR), '3h ago');
  assert.equal(ago(new Date(2026, 10, 11, 10, 0).getTime()), 'yesterday');
  assert.equal(ago(new Date(2026, 10, 3, 10, 0).getTime()), 'Nov 3');
  assert.equal(ago(new Date(2025, 10, 3, 10, 0).getTime()), 'Nov 3, 2025');
});

test('short row time counts from when the state began', () => {
  assert.equal(rowTime(session({ state: 'needsYou', stateSince: NOW - 4 * MIN })), '4m');
  assert.equal(rowTime(session({ state: 'working', stateSince: NOW - 10_000 })), '<1m');
  assert.equal(rowTime(session({ state: 'done', stateSince: NOW - 22 * HOUR })), '22h');
  assert.equal(rowTime(session({ state: 'done', stateSince: new Date(2026, 10, 11, 9, 0).getTime() })), 'yesterday');
  assert.equal(rowTime(session({ state: 'done', stateSince: new Date(2026, 10, 3, 9, 0).getTime() })), 'Nov 3');
});

test('idle rows count from the last activity', () => {
  const s = session({ state: 'idle', stateSince: NOW - 5 * MIN, updatedAt: NOW - 2 * HOUR });
  assert.equal(rowTime(s), '2h');
});

test('hover card wording per state', () => {
  assert.equal(stateTime(session({ state: 'needsYou', stateSince: NOW - 4 * MIN })).text, 'needs you · 4m');
  assert.equal(stateTime(session({ state: 'working', stateSince: NOW - (HOUR + 5 * MIN) })).text, 'running · 1h 5m');
  assert.equal(stateTime(session({ state: 'done', stateSince: NOW - 12 * MIN })).text, 'ready · 12m ago');
  assert.equal(stateTime(session({ state: 'idle', updatedAt: new Date(2026, 10, 11, 9, 0).getTime() })).text, 'idle · yesterday');
});

test('without a state start time, the last update is used', () => {
  assert.equal(stateTime(session({ state: 'working', updatedAt: NOW - 3 * MIN })).text, 'running · 3m');
});

test('prompt stamps: time only today, date and time before today', () => {
  assert.match(stamp(NOW - HOUR), /^2:00\s?PM$/);
  assert.match(stamp(new Date(2026, 10, 6, 14, 55).getTime()), /^Nov 6, 2:55\s?PM$/);
});

test('token counts are shortened', () => {
  assert.equal(compactNumber(0), '0');
  assert.equal(compactNumber(950), '950');
  assert.equal(compactNumber(1000), '1k');
  assert.equal(compactNumber(18539), '18.5k');
  assert.equal(compactNumber(250_400), '250k');
  assert.equal(compactNumber(3_640_455), '3.6M');
});
