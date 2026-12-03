// Tests for hooks/agenttop-hook.js: the script Claude Code runs on each event.
// Each test runs the real script with Node, in a throwaway Claude folder.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';

const HOOK = path.resolve('hooks/agenttop-hook.js');
let dir: string;

beforeEach(() => (dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agenttop-hook-'))));
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

// Run the hook once with this event (an object, or raw text).
function run(event: object | string) {
  const env: NodeJS.ProcessEnv = { ...process.env, CLAUDE_CONFIG_DIR: dir };
  const input = typeof event === 'string' ? event : JSON.stringify({ session_id: 's1', cwd: '/proj', ...event });
  return spawnSync(process.execPath, [HOOK], { input, env, encoding: 'utf8' });
}
const statusFile = (id = 's1') => path.join(dir, 'agenttop', 'sessions', `${id}.json`);
const status = (id = 's1') => JSON.parse(fs.readFileSync(statusFile(id), 'utf8'));

test('a prompt marks the session running and records the prompt', () => {
  run({ hook_event_name: 'UserPromptSubmit', prompt: 'fix the login bug', session_title: 'Login bug', transcript_path: '/t.jsonl' });
  const s = status();
  assert.equal(s.agent, 'claude');
  assert.equal(s.state, 'working');
  assert.equal(s.cwd, '/proj');
  assert.equal(s.title, 'Login bug');
  assert.equal(s.transcriptPath, '/t.jsonl');
  assert.equal(s.prompts.length, 1);
  assert.equal(s.prompts[0].text, 'fix the login bug');
  assert.ok(s.prompts[0].at > 0 && s.startedAt > 0 && s.stateSince > 0);
});

test('pasted content is replaced with [pasted text]', () => {
  run({ hook_event_name: 'UserPromptSubmit', prompt: 'look <pasted_content id="1">huge log</pasted_content id="1">' });
  assert.equal(status().prompts[0].text, 'look [pasted text]');
});

test('permission requests mark it "needs you" with a reason', () => {
  const cases: [string, object, string][] = [
    ['Bash', { command: 'npm   test' }, 'Permission to run: npm test'],
    ['Edit', { file_path: '/proj/src/auth.ts' }, 'Permission to edit: auth.ts'],
    ['Write', { file_path: 'notes.md' }, 'Permission to edit: notes.md'],
    ['WebFetch', { url: 'https://example.com' }, 'Permission to fetch: https://example.com'],
    ['WebSearch', { query: 'node test runner' }, 'Permission to search the web: node test runner'],
    ['SomeTool', {}, 'Permission to use SomeTool'],
  ];
  for (const [tool_name, tool_input, reason] of cases) {
    run({ hook_event_name: 'PermissionRequest', tool_name, tool_input });
    assert.equal(status().state, 'needsYou', tool_name);
    assert.equal(status().waitingFor, reason, tool_name);
  }
});

test('long commands are shortened to 80 characters', () => {
  run({ hook_event_name: 'PermissionRequest', tool_name: 'Bash', tool_input: { command: 'x'.repeat(200) } });
  const reason: string = status().waitingFor;
  assert.ok(reason.endsWith('…'));
  assert.equal(reason.length, 'Permission to run: '.length + 80);
});

test('a question from Claude marks it "needs you"', () => {
  run({ hook_event_name: 'PreToolUse', tool_name: 'AskUserQuestion', tool_input: { questions: [{ question: 'Which database?' }] } });
  assert.equal(status().state, 'needsYou');
  assert.equal(status().waitingFor, 'Claude asked: Which database?');
});

test('other tools before they run do not change the state', () => {
  run({ hook_event_name: 'UserPromptSubmit', prompt: 'hi' });
  run({ hook_event_name: 'PreToolUse', tool_name: 'Bash' });
  assert.equal(status().state, 'working');
});

test('after a tool runs, it is running again and the reason is cleared', () => {
  run({ hook_event_name: 'PermissionRequest', tool_name: 'Bash', tool_input: { command: 'ls' } });
  run({ hook_event_name: 'PostToolUse', tool_name: 'Bash' });
  assert.equal(status().state, 'working');
  assert.equal(status().waitingFor, undefined);
});

test('notifications: permission prompts mean "needs you", idle prompts do not', () => {
  run({ hook_event_name: 'UserPromptSubmit', prompt: 'hi' });
  run({ hook_event_name: 'Notification', notification_type: 'idle_prompt', message: 'waiting for input' });
  assert.equal(status().state, 'working');

  run({ hook_event_name: 'Notification', notification_type: 'permission_prompt', message: 'Claude needs your permission' });
  assert.equal(status().state, 'needsYou');
  assert.equal(status().waitingFor, 'Claude needs your permission');
});

test('a notification keeps a more specific reason', () => {
  run({ hook_event_name: 'PermissionRequest', tool_name: 'Bash', tool_input: { command: 'npm test' } });
  run({ hook_event_name: 'Notification', notification_type: 'permission_prompt', message: 'Claude needs your permission' });
  assert.equal(status().waitingFor, 'Permission to run: npm test');
});

test('finishing marks it done', () => {
  run({ hook_event_name: 'UserPromptSubmit', prompt: 'hi' });
  run({ hook_event_name: 'Stop' });
  assert.equal(status().state, 'done');
});

test('the state time only restarts when the state changes', () => {
  run({ hook_event_name: 'UserPromptSubmit', prompt: 'one' });
  const first = status().stateSince;
  run({ hook_event_name: 'PostToolUse', tool_name: 'Read' });
  run({ hook_event_name: 'UserPromptSubmit', prompt: 'two' });
  assert.equal(status().stateSince, first);
  run({ hook_event_name: 'Stop' });
  assert.ok(status().stateSince >= first);
  assert.equal(status().prompts.length, 2);
});

test('only the last 100 prompts are kept', () => {
  fs.mkdirSync(path.dirname(statusFile()), { recursive: true });
  const prompts = Array.from({ length: 100 }, (_, i) => ({ text: `p${i}`, at: i }));
  fs.writeFileSync(statusFile(), JSON.stringify({ agent: 'claude', sessionId: 's1', state: 'done', prompts }));
  run({ hook_event_name: 'UserPromptSubmit', prompt: 'newest' });
  const kept = status().prompts;
  assert.equal(kept.length, 100);
  assert.equal(kept[0].text, 'p1');
  assert.equal(kept.at(-1).text, 'newest');
});

test('ending the session deletes its status file', () => {
  run({ hook_event_name: 'UserPromptSubmit', prompt: 'hi' });
  run({ hook_event_name: 'SessionEnd', reason: 'other' });
  assert.equal(fs.existsSync(statusFile()), false);
});

test('never prints anything and always exits successfully', () => {
  const events = [
    { hook_event_name: 'SessionStart', source: 'startup' },
    { hook_event_name: 'UserPromptSubmit', prompt: 'hi' },
    { hook_event_name: 'PermissionRequest', tool_name: 'Bash', tool_input: { command: 'ls' } },
    { hook_event_name: 'Stop' },
    'not json at all',
    '',
  ];
  for (const e of events) {
    const r = run(e);
    assert.equal(r.status, 0);
    assert.equal(r.stdout, '', 'Claude reads stdout for some events, so it must stay empty');
  }
});

test('unsafe or missing session ids are ignored', () => {
  for (const id of ['../../etc/passwd', 'a/b', '', undefined]) {
    const r = run(JSON.stringify({ session_id: id, hook_event_name: 'Stop' }));
    assert.equal(r.status, 0);
  }
  assert.equal(fs.existsSync(path.join(dir, 'agenttop', 'sessions')), false);
});

test('the event log is off by default and never contains prompt text', () => {
  run({ hook_event_name: 'UserPromptSubmit', prompt: 'secret prompt' });
  const log = path.join(dir, 'agenttop', 'events.log');
  assert.equal(fs.existsSync(log), false);

  fs.writeFileSync(path.join(dir, 'agenttop', 'debug'), '');
  run({ hook_event_name: 'UserPromptSubmit', prompt: 'secret prompt' });
  run({ hook_event_name: 'PermissionRequest', tool_name: 'Bash', tool_input: { command: 'ls' } });
  const text = fs.readFileSync(log, 'utf8');
  assert.match(text, /UserPromptSubmit/);
  assert.match(text, /tool=Bash/);
  assert.doesNotMatch(text, /secret prompt/);
});
