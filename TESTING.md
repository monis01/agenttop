# Help test agenttop

Thanks for trying agenttop! It shows all your Claude Code chats in your editor's sidebar: which are running, ready for your next message, or waiting for you, and what you asked in each. This guide takes about **15 minutes**.

Everything stays on your computer: agenttop makes no network requests and collects no data. Nothing is sent to us unless you choose to open an issue.

## What you need

- VS Code 1.90+ or Cursor (other VS Code–based editors welcome too)
- The Claude Code extension, signed in
- [Node.js](https://nodejs.org) (run `node -v` in a terminal to check)

## 1. Install

1. Download `agenttop-0.1.0.vsix` from the [latest release](https://github.com/monis01/agenttop/releases) (or the file you were sent).
2. In your editor: **Extensions** view → **⋯** (top right of the panel) → **Install from VSIX…** → pick the file.
3. Open the **Explorer** (top icon in the left bar). You should see a **Claude Sessions** section.

## 2. Set up

1. In **Claude Sessions**, click **⋯** → **Set Up Session Tracking** → **Set Up**.
   - It asks first, backs up `~/.claude/settings.json`, and adds a few Claude Code hooks. Your own settings are kept.
2. Open the Command Palette (<kbd>Cmd</kbd>/<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd>) → **agenttop: Check Setup**. Every line should show ✓ (the "last hook event" line turns ✓ after step 3 below).

## 3. Try these and tick what works

Open **new** Claude Code chats for these (chats opened before setup may need a restart).

**Status**

- [ ] Open a new chat → a row appears, named **New chat**
- [ ] Send a prompt → the row shows a **gold spinner** (Running) and a time counting up
- [ ] Ask *"create a file called test.txt"* → the row turns **🔔 blue** (Needs you), the status bar shows a blue bell, and the section header shows a number
- [ ] Hover the blue row → it says **why** it's waiting, e.g. *Permission to edit: test.txt*
- [ ] Approve → back to Running, then a **green dot** (Ready: your turn)
- [ ] Close the chat tab → its row disappears within a second

**Jumping between chats**

- [ ] With a chat waiting (🔔), press <kbd>Cmd</kbd>+<kbd>Alt</kbd>+<kbd>W</kbd> (macOS) or <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>W</kbd> → you land on that chat
- [ ] Hover any row → click **↗** → that chat opens (no new empty chat is created)

**What you asked**

- [ ] Click a chat's row → your prompts are listed, newest first
- [ ] Hover a prompt → full text, when you sent it, and tokens used
- [ ] Move your mouse **into** that card → it stays open; you can scroll and click **Copy prompt**
- [ ] Paste a screenshot into a chat, then hover that prompt → small image previews, nothing overlapping

**Tidying the list**

- [ ] Hover a row → click the **hide** button (eye icon) → the row disappears; the header says "1 hidden"
- [ ] **⋯** → **Show Hidden Sessions** → bring it back
- [ ] Hide a chat, then send it a new prompt → it comes back by itself

**More than one window** (if you can)

- [ ] Open a second editor window with a different chat → each window lists **only its own** chats
- [ ] Click the filter button in the section header → you see chats from all windows

**Cleanup**

- [ ] **⋯** → **Remove Session Tracking** → `~/.claude/settings.json` has no `agenttop` entries, and your other settings are unchanged

## 4. Tell us how it went

[Open an issue](https://github.com/monis01/agenttop/issues/new) (or reply to whoever sent you this) with:

- **What didn't work**, using the item text from the list above
- **Your setup:** operating system (macOS / Windows / Linux), editor and version, Claude Code version
- **The output of agenttop: Check Setup** (it shows only paths and ✓/✗, no chat content)
- **A screenshot**, if it helps. Please check it doesn't show anything private from your chats.

Things that worked are useful too, especially on **Windows** and **Linux**, which haven't been tested much yet.

## Uninstalling

Extensions view → agenttop → **Uninstall**, then restart the editor. agenttop removes its hooks automatically (after a backup), unless it's still installed in another editor.
