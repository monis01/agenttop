# Changelog

## 0.1.0 (unreleased)

First public preview.

Fixes and additions from testing ([#1](https://github.com/monis01/agenttop/issues/1)):

- Show only this window's chats by default (setting `agenttop.show`: `thisWindow` or `all`).
- Image previews no longer break into raw `<img…` text, and keep their shape.
- Prompt hover card: Copy prompt and Open chat links; the card stays open when you move into it; shows tokens used in plain words; "Prompt 2/2".
- Hide button on each row; "Done" is now "Ready" with a green dot (Claude replied, your turn), since a check mark wrongly suggested success; Idle rows no longer look disabled.
- Hide a session from the list; it returns when it needs you or gets a new prompt. "Show Hidden Sessions" brings hidden ones back.

- Claude Sessions list in the Explorer: Needs you, Running, Ready and Idle, with time in the current state.
- Why a session is waiting (e.g. "Permission to run: npm test").
- Your prompts per session, newest first, with full text and image previews on hover. Copy a prompt from the right-click menu.
- Open or focus a session's Claude Code tab.
- "Go to Next Session That Needs You" (Cmd/Ctrl+Alt+W).
- Status bar count with a summary card.
- One-time, consent-based hook setup with backup; "Remove Session Tracking"; automatic cleanup on uninstall.
- "Check Setup" report.
- Session ID behind an ⓘ icon in the session card; click to copy.
