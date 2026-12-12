import { execFile } from 'child_process';

// Answers "was this Claude chat started by THIS editor window?".
//
// Each editor window runs its extensions, Claude Code's included, in one
// background process (the "extension host"). agenttop runs in that same
// process, so `process.pid` is this window's extension host. A chat opened
// in this window's Claude panel is a child process of it.
//
// Looking up a parent process means asking the OS (`ps` on macOS/Linux,
// PowerShell on Windows), which takes a moment. So lookups run in the
// background and are remembered: a process's parent never changes.

const MAX_LEVELS = 4; // Claude may sit a level or two below the extension host
const parentCache = new Map<number, number | null>(); // pid -> parent pid (null: unknown/ended)
const pending = new Set<number>();
const answers = new Map<number, boolean>(); // chat pid -> started by this window?

// true/false once known; undefined while the lookup is still running.
export function startedByThisWindow(pid: number): boolean | undefined {
  if (answers.has(pid)) return answers.get(pid);
  if (!pending.has(pid)) {
    pending.add(pid);
    walkUp(pid, MAX_LEVELS).then((result) => {
      answers.set(pid, result);
      pending.delete(pid);
    });
  }
  return undefined;
}

async function walkUp(pid: number, levels: number): Promise<boolean> {
  let current = pid;
  for (let i = 0; i < levels; i++) {
    const parent = await parentOf(current);
    if (parent === null || parent <= 1) return false;
    if (parent === process.pid) return true;
    current = parent;
  }
  return false;
}

function parentOf(pid: number): Promise<number | null> {
  if (parentCache.has(pid)) return Promise.resolve(parentCache.get(pid)!);
  const [cmd, args] =
    process.platform === 'win32'
      ? ['powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `(Get-CimInstance Win32_Process -Filter "ProcessId=${pid}").ParentProcessId`]]
      : ['ps', ['-o', 'ppid=', '-p', String(pid)]];
  return new Promise((resolve) => {
    execFile(cmd, args as string[], { timeout: 5000, windowsHide: true }, (_err, stdout) => {
      const n = parseInt(String(stdout ?? '').trim(), 10);
      const parent = Number.isFinite(n) ? n : null;
      parentCache.set(pid, parent);
      resolve(parent);
    });
  });
}
