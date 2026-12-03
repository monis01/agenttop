# agenttop

**Like `top`, for your AI agent sessions.** Currently supports Claude Code.

> **Preview.** Early version: feedback and bug reports are very welcome.

agenttop shows all your Claude Code chat sessions in one place: which are running, done, or waiting for you, and what you asked in each, right inside VS Code, Cursor, and other VS Code–based editors. Jump to any chat in one click. Open source, fully local, and unofficial: not affiliated with Anthropic.

<!-- TODO: add a short GIF or screenshot here, e.g. ![agenttop](media/demo.gif) -->

## What you get

**A "Claude Sessions" list in the Explorer.** One row per open chat, with its title and how long it has been in its current state.

| Icon | State | Meaning |
|---|---|---|
| 🔔 blue | **Needs you** | Claude is waiting for a permission or an answer |
| spinner, gold | **Running** | Claude is working |
| ✓ green | **Done** | Finished; waiting for your next prompt |
| ○ grey | **Idle** | Nothing happening for a while |

- **Why it's waiting.** Hover a session to see, for example, "Permission to run: npm test" or "Claude asked: Which database?".
- **What you asked.** Expand a session to see every prompt you sent, newest first. Hover a prompt for the full text, when you sent it, and previews of any images you attached. Right-click a prompt to copy it.
- **Jump to a chat.** Click the ↗ button on a row to open or focus that Claude Code tab.
- **Next session that needs you.** Press <kbd>Cmd</kbd>+<kbd>Alt</kbd>+<kbd>W</kbd> (macOS) or <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>W</kbd> (Windows/Linux) to jump to the chat that has waited longest. Press again for the next one.
- **Status bar.** A quiet session count that turns blue with a bell when something needs you. Hover it for a summary.
- **Session ID.** Hover the ⓘ next to a session's title to see its Claude session ID; click to copy it (handy for `claude --resume <id>`).

## Install

| Editor | Where to get it |
|---|---|
| **VS Code** | Extensions view → search **agenttop** (Visual Studio Marketplace) |
| **Cursor, Windsurf, VSCodium** and other VS Code–based editors | Extensions view → search **agenttop** (Open VSX) |
| Any of the above, manually | Download the `.vsix` from [GitHub Releases](https://github.com/monis01/Waitlight/releases), then Extensions view → **⋯** → **Install from VSIX…** |

**Requirements**

- Claude Code (the VS Code extension or the CLI)
- [Node.js](https://nodejs.org), used to run the small hook script
- VS Code 1.90 or newer, or an editor based on it

## Setup

1. Install agenttop. Your open Claude Code chats appear in **Explorer → Claude Sessions** straight away, showing Running and Done.
2. To also see **Needs you**, run **agenttop: Set Up Session Tracking** (or use the button in the Claude Sessions list). agenttop asks first, then:
   - backs up `~/.claude/settings.json`,
   - adds a few [Claude Code hooks](https://code.claude.com/docs/en/hooks), keeping all your existing settings and hooks,
   - copies a small script to `~/.claude/agenttop/`.
3. Start a new chat. Chats that were already open may need a restart to pick up the hooks.

## Commands

Open the Command Palette (<kbd>Cmd</kbd>/<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd>) and type **agenttop**:

| Command | What it does |
|---|---|
| Set Up Session Tracking | One-time setup for the Needs you state (asks first, backs up your settings) |
| Remove Session Tracking | Removes only agenttop's hook entries |
| Go to Next Session That Needs You | Jumps to the longest-waiting chat (<kbd>Cmd</kbd>/<kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>W</kbd>) |
| Check Setup | Shows what's installed and when the last event arrived |
| Refresh | Re-reads all sessions |

The ⋯ menu on the Claude Sessions list has the same actions, plus a filter button to show only this window's folder.

## Privacy

Everything stays on your computer. agenttop makes **no network requests** and collects **no telemetry**.

It only reads files Claude Code already keeps on your machine (your open chats and chat logs in `~/.claude/`) and the small status files its own hook script writes there.

## Removing agenttop

- **agenttop: Remove Session Tracking** removes only agenttop's hook entries (after a backup). Your other settings and hooks are untouched.
- **Uninstalling the extension** does the same automatically after the editor restarts, and deletes `~/.claude/agenttop/`, unless agenttop is still installed in another editor that uses the hooks.

## Settings

| Setting | Default | What it does |
|---|---|---|
| `agenttop.show` | `all` | Show sessions from all folders, or only this window's (also the filter button in the list) |
| `agenttop.idleAfterMinutes` | `30` | A Done session turns grey (Idle) after this many quiet minutes |
| `agenttop.maxTitleLength` | `24` | Longest title shown before it's shortened, so the time stays visible |

## Troubleshooting

Start with **agenttop: Check Setup**. Each line is marked ✓ or ✗:

- **Sessions never turn blue (Needs you).** Run **Set Up Session Tracking**, then start a new chat.
- **"Node.js not found".** Install Node.js, then run **Set Up Session Tracking** again. If you install or move Node later (for example with nvm), run it again too.
- **↗ says the chat belongs to another folder.** Claude Code can only reopen a chat from a window that has that chat's folder open.
- **The shortcut does nothing.** Another extension may use <kbd>Cmd</kbd>/<kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>W</kbd>. Change it in **Keyboard Shortcuts** (search "agenttop").

Still stuck? [Open an issue](https://github.com/monis01/Waitlight/issues) with the Check Setup output.

## Known limitations

- Claude Code reports "needs you" through hooks only, so that state needs the one-time setup.
- After you approve a permission, a session can stay blue until the approved tool finishes.
- The list of open chats and the chat logs are internal Claude Code files. A Claude Code update could change them; agenttop then falls back to the hooks.
- Tested on macOS so far. Windows and Linux are supported in the code but not yet tested; reports are welcome.

## Contributing

Issues and pull requests are welcome at [github.com/monis01/Waitlight](https://github.com/monis01/Waitlight).

```sh
npm install
npm test          # unit tests
npm run fake:live # fake sessions for UI work; then F5 → "Run agenttop (fake sessions)"
npm run package   # build a .vsix to install by hand
```

## License

[MIT](LICENSE). agenttop is an independent, unofficial project and is not affiliated with or endorsed by Anthropic. "Claude" and "Claude Code" are trademarks of Anthropic.
