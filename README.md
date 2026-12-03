# agenttop

**Like `top`, for your AI agent sessions.** Currently supports Claude Code.

> **Preview.** Early version: feedback and bug reports are very welcome.

agenttop shows all your Claude Code chat sessions in one place: which are running, done, or waiting for you, and what you asked in each, right inside VS Code, Cursor, and other VS Code–based editors. Jump to any chat in one click. Open source, fully local, and unofficial: not affiliated with Anthropic.

<!-- Demo GIF goes here once recorded (see "Screenshots and demo" below):
![agenttop: three Claude Code chats, one needs you, jump to it](media/screenshots/demo.gif)
-->

## What is this?

When you run several Claude Code chats at once, it's hard to keep track of them:

- Which chat is still **working**?
- Which one is **waiting for you** to approve something or answer a question?
- Which one has **finished**?
- And what did you ask in each one, without scrolling back through long chats?

agenttop answers all four from a single list in your editor's sidebar, like the `top` command does for running processes. It reads only what Claude Code already stores on your computer, plus a few optional [Claude Code hooks](https://code.claude.com/docs/en/hooks) for the "waiting for you" state. Nothing leaves your machine.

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

<!-- Screenshots go here once taken:
![The Claude Sessions list](media/screenshots/list.png)
![Hover card of a session that needs you](media/screenshots/needs-you.png)
-->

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

## How to use it

### 1. First-time setup (about 1 minute)

1. **Install agenttop** (see above).
2. **Open the list:** in the Explorer (top icon in the left bar), find the **Claude Sessions** section. Your open Claude Code chats are already there, showing **Running** and **Done**.
3. **Turn on "Needs you":** click **Set Up Session Tracking** in the list's **⋯** menu (or run **agenttop: Set Up Session Tracking** from the Command Palette). agenttop explains what it will change and asks first. If you agree, it:
   - backs up `~/.claude/settings.json`,
   - adds a few Claude Code hooks, keeping all your existing settings and hooks,
   - copies a small script to `~/.claude/agenttop/`.
4. **Start a new Claude Code chat.** Chats that were already open may need a restart to pick up the hooks.
5. **Check it worked:** run **agenttop: Check Setup**. Every line should show ✓.

### 2. Everyday use

| You want to… | Do this |
|---|---|
| See which chats need you | Look for 🔔 blue rows, the blue bell in the status bar, or the number badge on **Claude Sessions** |
| Know why a chat is waiting | Hover its row |
| Jump to the chat that has waited longest | <kbd>Cmd</kbd>/<kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>W</kbd> (press again for the next one) |
| Open any chat | Hover its row and click ↗ |
| See what you asked | Expand the chat (›); hover a prompt for its full text and images |
| Reuse a prompt | Right-click it → **Copy Prompt** |
| See only this window's chats | Click the filter button in the list's title bar |
| Get a chat's session ID | Hover the chat, then hover or click the ⓘ next to its title |

### 3. Try it out in 5 minutes

A quick way to see every feature working:

1. Open two Claude Code chats.
2. In the first, ask something that needs approval, for example: *"Create a file called test.txt"*. The row turns **🔔 blue** and the hover shows *"Permission to edit: test.txt"*.
3. In the second, ask a longer task, for example: *"Explain this project's structure"*. The row shows the **gold spinner** (Running).
4. Press <kbd>Cmd</kbd>/<kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>W</kbd>. You land on the first chat. Approve the request: the row goes back to Running, then **✓ Done**.
5. Expand either chat to see your prompts. Paste an image into a chat, then hover that prompt to see the preview.
6. Close a chat tab. Its row disappears within a second.

## Commands

Open the Command Palette (<kbd>Cmd</kbd>/<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd>) and type **agenttop**:

| Command | What it does |
|---|---|
| Set Up Session Tracking | One-time setup for the Needs you state (asks first, backs up your settings) |
| Remove Session Tracking | Removes only agenttop's hook entries |
| Go to Next Session That Needs You | Jumps to the longest-waiting chat (<kbd>Cmd</kbd>/<kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>W</kbd>) |
| Check Setup | Shows what's installed and when the last event arrived |
| Refresh | Re-reads all sessions |

## Settings

| Setting | Default | What it does |
|---|---|---|
| `agenttop.show` | `all` | Show sessions from all folders, or only this window's (also the filter button in the list) |
| `agenttop.idleAfterMinutes` | `30` | A Done session turns grey (Idle) after this many quiet minutes |
| `agenttop.maxTitleLength` | `24` | Longest title shown before it's shortened, so the time stays visible |

## Privacy

Everything stays on your computer. agenttop makes **no network requests** and collects **no telemetry**.

It only reads files Claude Code already keeps on your machine (your open chats and chat logs in `~/.claude/`) and the small status files its own hook script writes there.

## Removing agenttop

- **agenttop: Remove Session Tracking** removes only agenttop's hook entries (after a backup). Your other settings and hooks are untouched.
- **Uninstalling the extension** does the same automatically after the editor restarts, and deletes `~/.claude/agenttop/`, unless agenttop is still installed in another editor that uses the hooks.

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

---

## Development

### Run it from source

```sh
git clone https://github.com/monis01/Waitlight.git
cd Waitlight
npm install
```

Then open the folder in VS Code, choose a launch configuration in **Run and Debug**, and press <kbd>F5</kbd>. A second editor window opens with agenttop loaded:

| Launch configuration | Use it for |
|---|---|
| **Run agenttop (real Claude sessions)** | Testing with your real Claude Code chats |
| **Run agenttop (fake sessions)** | UI work without Claude. First run `npm run fake:live` to create pretend sessions that change state every few seconds. The list header says "Fake sessions" in this mode. |

After editing code, press <kbd>Cmd</kbd>/<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>F5</kbd> to reload the test window.

### Project structure

| Path | What it does |
|---|---|
| `src/extension.ts` | Starts everything and registers commands |
| `src/model/` | The session data and the store that combines all sources |
| `src/claude/` | Everything Claude-specific: hook setup, open-chat list, chat logs, opening chats |
| `src/ui/` | The sidebar list, status bar, hover cards, colors and wording |
| `hooks/agenttop-hook.js` | The script Claude Code runs on each event |
| `src/uninstall.ts` | Cleanup that runs when the extension is uninstalled |
| `test/` | Automated tests |

### Testing

**Automated tests:**

```sh
npm test
```

**Build the install file** (`.vsix`) to test in another editor (Cursor, Windsurf…) or on another computer:

```sh
npm run package
```

**What is tested so far**

75 automated tests run in about a second with `npm test`:

| Area | Test file | Automated tests | Checked by hand |
|---|---|---|---|
| Hook script: state changes, waiting reasons, prompts, never prints, never fails | `hookScript.test.ts` | ✅ 16 | ✅ |
| Which state to show, idle timeout, list order, longest-waiting first | `stateRules.test.ts` | ✅ 13 | ✅ |
| Reading chat logs: prompts, titles, images, growing files | `transcripts.test.ts` | ✅ 11 | ✅ |
| Adding/removing hooks in Claude's settings | `hookConfig.test.ts` | ✅ 8 | ✅ |
| Time wording ("needs you · 4m", "yesterday") | `format.test.ts` | ✅ 7 | ✅ |
| Image thumbnail grid | `thumbnails.test.ts` | ✅ 7 | ✅ |
| Uninstall cleanup (other editors, broken settings, symlinks) | `uninstall.test.ts` | ✅ 7 | ✅ |
| Reading Claude's list of open chats | `liveSessions.test.ts` | ✅ 6 | ✅ |
| Session list, hover cards, status bar (VS Code UI) | — | — | ✅ macOS, VS Code |
| Set Up / Remove Session Tracking dialogs | — | — (logic covered by `hookConfig`) | ⏳ not yet |
| Opening a chat (↗), shortcut, Check Setup, Copy Prompt | — | — | ↗ ✅; others ⏳ |
| Cursor, Windsurf | — | — | ⏳ not yet |
| Windows, Linux | — | — | ⏳ not yet |

The parts without automated tests are the ones that only run inside the editor (the list, dialogs, commands). They need manual checks or editor-based tests, which may come later.

### Screenshots and demo

Images live in `media/screenshots/` and are referenced from this README with relative paths. When packaging, `vsce` turns them into GitHub links, so they show up in the stores once the repository is pushed. Keep them out of the `.vsix` itself (they're excluded in `.vscodeignore`).

## Contributing

Issues and pull requests are welcome at [github.com/monis01/Waitlight](https://github.com/monis01/Waitlight). Please run `npm test` before opening a pull request.

## License

[MIT](LICENSE). agenttop is an independent, unofficial project and is not affiliated with or endorsed by Anthropic. "Claude" and "Claude Code" are trademarks of Anthropic.
