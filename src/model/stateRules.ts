// The rules for which state a session shows, when it turns idle, and how
// sessions are ordered. Pure functions (no VS Code, no files), so they're
// easy to test: see test/stateRules.test.ts.

import type { LiveSession } from '../claude/liveSessions';
import type { Session, SessionState } from './types';

// Which state to show, and (if known) when it began.
//  - "Needs you" comes only from our hooks. It ends when Claude reports idle
//    again after it (e.g. you denied a permission and Claude stopped).
//  - Running / Done come from Claude's own busy/idle flag.
//  - If Claude's flag is missing (older/newer Claude version), use hooks alone.
export function decideState(
  live: LiveSession,
  hooked: Session | undefined,
  hasPrompts: boolean,
): { state: SessionState; changedAt?: number } {
  if (hooked?.state === 'needsYou' && !(live.busy === false && (live.statusAt ?? 0) > (hooked.stateSince ?? 0))) {
    return { state: 'needsYou', changedAt: hooked.stateSince };
  }
  if (live.busy === true) return { state: 'working', changedAt: live.statusAt };
  if (live.busy === false) return { state: hasPrompts ? 'done' : 'idle', changedAt: live.statusAt };
  return { state: hooked?.state ?? 'idle', changedAt: hooked?.stateSince };
}

// "Done" turns grey (idle) after a quiet spell. Running and Needs you never do:
// a long task or an unanswered question is still worth your attention.
export function applyIdle(s: Session, now: number, idleMs: number): Session {
  return s.state === 'done' && now - (s.stateSince ?? s.updatedAt) > idleMs ? { ...s, state: 'idle' } : s;
}

// Stable order: newest session first, idle ones at the bottom.
// Deliberately NOT by state: a state change would make rows swap places,
// VS Code would redraw the whole list, and any open hover card would close.
// Color, badge and status bar show "needs you" instead.
export function sortSessions(sessions: Session[]): Session[] {
  const started = (s: Session) => s.startedAt ?? s.prompts?.[0]?.at ?? 0;
  const isIdle = (s: Session) => (s.state === 'idle' ? 1 : 0);
  return [...sessions].sort(
    (a, b) => isIdle(a) - isIdle(b) || started(b) - started(a) || a.sessionId.localeCompare(b.sessionId),
  );
}

// Sessions that need you, the one that has waited longest first.
export function needsYouLongestFirst(sessions: Session[]): Session[] {
  return sessions
    .filter((s) => s.state === 'needsYou')
    .sort((a, b) => (a.stateSince ?? a.updatedAt) - (b.stateSince ?? b.updatedAt));
}

// Does this session belong in "this window" view?
//  - Chats from Claude's editor panel ("claude-vscode"): only if this window
//    started them (checked via the process tree). While that check is still
//    running, fall back to the folder.
//  - Chats from a terminal (the Claude CLI): by folder, since terminals are
//    not started by the extension host.
export function belongsToThisWindow(
  s: Pick<Session, 'entrypoint'>,
  startedHere: boolean | undefined,
  inOpenFolder: boolean,
): boolean {
  const fromEditorPanel = typeof s.entrypoint === 'string' && s.entrypoint.startsWith('claude-vscode');
  if (fromEditorPanel && startedHere !== undefined) return startedHere;
  return inOpenFolder;
}
