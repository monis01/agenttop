import type { Session } from './types';

// Sessions you've hidden from the list ("Hide from List"). Hiding only
// affects agenttop's list; the Claude chat itself stays open.
//
// A hidden session comes back on its own when there's something new to see:
// it needs you, or you sent it a new prompt. You can also bring sessions back
// with "Show Hidden Sessions".

export interface HiddenEntry {
  prompts: number; // how many prompts it had when you hid it
}

// Where the hidden list is kept. In the extension this is VS Code's
// per-user storage (globalState); tests pass a plain object.
export interface HiddenStorage {
  get(key: string): Record<string, HiddenEntry> | undefined;
  update(key: string, value: Record<string, HiddenEntry>): unknown;
}

const KEY = 'agenttop.hiddenSessions';

export class HiddenSessions {
  constructor(private readonly storage: HiddenStorage) {}

  private all(): Record<string, HiddenEntry> {
    return { ...(this.storage.get(KEY) ?? {}) };
  }

  hide(session: Session): void {
    this.storage.update(KEY, { ...this.all(), [session.sessionId]: { prompts: session.prompts?.length ?? 0 } });
  }

  show(sessionIds: string[]): void {
    const all = this.all();
    for (const id of sessionIds) delete all[id];
    this.storage.update(KEY, all);
  }

  // Splits sessions into visible and hidden. Hidden sessions with something
  // new are un-hidden for good. Entries for chats that are no longer open
  // are forgotten, so the list doesn't grow forever.
  split(sessions: Session[]): { visible: Session[]; hidden: Session[] } {
    const all = this.all();
    const visible: Session[] = [];
    const hidden: Session[] = [];
    const keep: Record<string, HiddenEntry> = {};
    for (const s of sessions) {
      const entry = all[s.sessionId];
      if (entry && !hasNewActivity(s, entry)) {
        hidden.push(s);
        keep[s.sessionId] = entry;
      } else {
        visible.push(s);
      }
    }
    if (Object.keys(keep).length !== Object.keys(all).length) this.storage.update(KEY, keep);
    return { visible, hidden };
  }
}

export function hasNewActivity(s: Session, entry: HiddenEntry): boolean {
  return s.state === 'needsYou' || (s.prompts?.length ?? 0) > entry.prompts;
}
