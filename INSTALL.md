# Install agenttop in 5 steps

agenttop shows all your Claude Code chats in your editor's sidebar: which are running, ready for your next message, or waiting for you, and what you asked in each. Installing takes about 3 minutes.

![agenttop in action](media/screenshots/demo.gif)

## Before you start

You need:

- **VS Code** (1.90 or newer) or **Cursor**
- The **Claude Code** extension, installed and signed in
- **Node.js** (to check, run `node -v` in a terminal; if you get an error, install it from [nodejs.org](https://nodejs.org))

## The 5 steps

### 1. Get the file

You need one file: **`agenttop-0.1.0.vsix`**.

- If someone sent you a folder or zip, it's inside, next to this guide.
- Otherwise, download it from the [latest release](https://github.com/monis01/agenttop/releases).

Save it somewhere easy to find, such as your **Downloads** folder.

### 2. Install it

1. Open **VS Code** (or Cursor).
2. Open the **Extensions** view: <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>X</kbd> on macOS, <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>X</kbd> on Windows/Linux.
3. Click **⋯** (top right of the Extensions panel) → **Install from VSIX…**
4. **Pick the file `agenttop-0.1.0.vsix`** from step 1 → **Install**.

### 3. Open your project folder

**File → Open Folder…** → **pick the folder of the project you work on with Claude Code** → **Open**.

agenttop shows the Claude chats of the window you're in, so open the same folder you normally use Claude Code in.

### 4. Turn on session tracking (one time)

1. Click the **Explorer** icon (top icon in the left bar).
2. Find the **Claude Sessions** section (scroll down in the sidebar if needed).
3. Click **⋯** on the Claude Sessions header → **Set Up Session Tracking** → **Set Up**.

This lets agenttop see when a chat is waiting for you. It asks first, backs up your Claude settings, and keeps everything on your computer.

### 5. Start working

Open a **new** Claude Code chat and send a message. It appears in **Claude Sessions**:

| You see | It means |
|---|---|
| 🔔 blue bell | Claude is **waiting for you**: a permission or a question |
| gold spinner | Claude is **working** |
| ● green dot | Claude has **replied**; it's your turn |
| ○ grey ring | Nothing happening for a while |

- **Hover a chat** to see why it's waiting.
- **Click a chat** to see everything you asked in it.
- **↗** opens that chat.
- <kbd>Cmd</kbd>/<kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>W</kbd> jumps to the chat that has waited longest.

That's it. Keep working as usual, and glance at the sidebar or the status bar (bottom right) to see which chat needs you.

## Something not working?

- Open the Command Palette (<kbd>Cmd</kbd>/<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd>) → **agenttop: Check Setup**. Each line shows ✓ or ✗ and says what to fix.
- **Chats never turn blue?** Do step 4 again, then start a **new** chat.
- Still stuck? Send the Check Setup output to whoever sent you agenttop, or [open an issue](https://github.com/monis01/agenttop/issues).

Want to help test more features? See the [tester guide](TESTING.md).

## Removing it

**⋯** on Claude Sessions → **Remove Session Tracking**, then Extensions view → agenttop → **Uninstall**. agenttop cleans up after itself.

---

agenttop is open source, fully local (no data leaves your computer), and unofficial: not affiliated with Anthropic.
