// Tests for the cleanup that runs when agenttop is uninstalled.
// Runs the real built script (out-test/src/uninstall.js) against a fake home
// folder, placed inside a fake VS Code extensions folder like the real one.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';

const BUILT = path.resolve('out-test/src/uninstall.js');
const OUR_HOOK = '"/usr/local/bin/node" "/home/me/.claude/agenttop/agenttop-hook.js"';
let home: string;

beforeEach(() => {
  home = fs.mkdtempSync(path.join(os.tmpdir(), 'agenttop-home-'));
  fs.mkdirSync(path.join(home, '.claude', 'agenttop', 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(home, '.claude', 'agenttop', 'agenttop-hook.js'), '// hook');
});
afterEach(() => fs.rmSync(home, { recursive: true, force: true }));

const claude = (...p: string[]) => path.join(home, '.claude', ...p);
const settingsWithOurHook = () => ({
  effortLevel: 'high',
  hooks: {
    Stop: [{ hooks: [{ type: 'command', command: 'say done' }] }, { hooks: [{ type: 'command', command: OUR_HOOK }] }],
    SessionEnd: [{ hooks: [{ type: 'command', command: OUR_HOOK }] }],
  },
});
const writeSettings = (data: object | string) =>
  fs.writeFileSync(claude('settings.json'), typeof data === 'string' ? data : JSON.stringify(data, null, 2));
const readSettings = () => JSON.parse(fs.readFileSync(claude('settings.json'), 'utf8'));
const backups = () => fs.readdirSync(claude()).filter((n) => n.startsWith('settings.json.agenttop-backup-'));

// Install the built script as if it were agenttop in VS Code, then run it.
function uninstall(env: NodeJS.ProcessEnv = {}) {
  const dist = path.join(home, '.vscode', 'extensions', 'monis01.agenttop-0.1.0', 'dist');
  fs.mkdirSync(dist, { recursive: true });
  fs.copyFileSync(BUILT, path.join(dist, 'uninstall.js'));
  const base = { ...process.env, HOME: home, USERPROFILE: home };
  delete base.CLAUDE_CONFIG_DIR;
  return spawnSync(process.execPath, [path.join(dist, 'uninstall.js')], { env: { ...base, ...env }, encoding: 'utf8' });
}
const alsoInstalledIn = (editorFolder: string) =>
  fs.mkdirSync(path.join(home, editorFolder, 'extensions', 'monis01.agenttop-0.1.0'), { recursive: true });

test('removes only our hooks, keeps everything else, and makes a backup', () => {
  writeSettings(settingsWithOurHook());
  assert.equal(uninstall().status, 0);
  assert.deepEqual(readSettings(), { effortLevel: 'high', hooks: { Stop: [{ hooks: [{ type: 'command', command: 'say done' }] }] } });
  assert.equal(backups().length, 1);
  assert.deepEqual(JSON.parse(fs.readFileSync(claude(backups()[0]), 'utf8')), settingsWithOurHook());
  assert.equal(fs.existsSync(claude('agenttop')), false);
});

test('leaves everything alone if agenttop is still installed in another editor', () => {
  writeSettings(settingsWithOurHook());
  alsoInstalledIn('.cursor');
  uninstall();
  assert.deepEqual(readSettings(), settingsWithOurHook());
  assert.equal(backups().length, 0);
  assert.ok(fs.existsSync(claude('agenttop', 'agenttop-hook.js')));
});

test('an install marked for deletion (".obsolete") does not count', () => {
  writeSettings(settingsWithOurHook());
  alsoInstalledIn('.cursor');
  fs.writeFileSync(path.join(home, '.cursor', 'extensions', '.obsolete'), JSON.stringify({ 'monis01.agenttop-0.1.0': true }));
  uninstall();
  assert.equal(JSON.stringify(readSettings()).includes('agenttop-hook.js'), false);
  assert.equal(fs.existsSync(claude('agenttop')), false);
});

test('an unreadable settings file is left untouched, and so is our script', () => {
  writeSettings('{ "hooks": broken');
  assert.equal(uninstall().status, 0);
  assert.equal(fs.readFileSync(claude('settings.json'), 'utf8'), '{ "hooks": broken');
  assert.ok(fs.existsSync(claude('agenttop', 'agenttop-hook.js')), 'deleting it would break hooks that may still exist');
});

test('settings without our hooks are not rewritten or backed up', () => {
  writeSettings({ effortLevel: 'high' });
  const before = fs.readFileSync(claude('settings.json'), 'utf8');
  uninstall();
  assert.equal(fs.readFileSync(claude('settings.json'), 'utf8'), before);
  assert.equal(backups().length, 0);
  assert.equal(fs.existsSync(claude('agenttop')), false);
});

test('no settings file at all: still cleans up our folder without errors', () => {
  assert.equal(uninstall().status, 0);
  assert.equal(fs.existsSync(claude('agenttop')), false);
});

test('respects CLAUDE_CONFIG_DIR', () => {
  const custom = path.join(home, 'custom-claude');
  fs.mkdirSync(path.join(custom, 'agenttop'), { recursive: true });
  fs.writeFileSync(path.join(custom, 'settings.json'), JSON.stringify(settingsWithOurHook()));
  writeSettings(settingsWithOurHook()); // the default folder must NOT be touched
  uninstall({ CLAUDE_CONFIG_DIR: custom });
  assert.equal(JSON.stringify(JSON.parse(fs.readFileSync(path.join(custom, 'settings.json'), 'utf8'))).includes('agenttop-hook.js'), false);
  assert.equal(fs.existsSync(path.join(custom, 'agenttop')), false);
  assert.deepEqual(readSettings(), settingsWithOurHook());
});
