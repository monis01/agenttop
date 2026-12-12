import * as vscode from 'vscode';
import { checkSetup } from './claude/checkSetup';
import { isTrackingSetUp, refreshInstalledScript, removeTracking, setUpTracking } from './claude/installer';
import { openClaudeSession } from './claude/openSession';
import { HiddenSessions } from './model/hidden';
import { SessionStore } from './model/sessionStore';
import { needsYouLongestFirst } from './model/stateRules';
import { initPreviews } from './ui/previews';
import { COPY_ID_COMMAND, COPY_PROMPT_COMMAND, HIDE_COMMAND, Node, OPEN_COMMAND, SessionTreeProvider } from './ui/sessionTree';
import { StatusBar } from './ui/statusBar';

// VS Code calls activate() once, shortly after the editor starts
// (see "activationEvents" in package.json). We wire the pieces together here.
export function activate(context: vscode.ExtensionContext) {
  initPreviews(context.globalStorageUri.fsPath); // private folder for image previews
  const hidden = new HiddenSessions(context.globalState); // remembered across restarts, on this computer
  const store = new SessionStore(hidden);
  const statusBar = new StatusBar(store);
  const tree = new SessionTreeProvider(store);
  const view = vscode.window.createTreeView('agenttop.sessions', { treeDataProvider: tree, showCollapseAll: true });

  // Number badge on the section header when sessions need you.
  const updateBadge = () => {
    const n = store.getSessions().filter((s) => s.state === 'needsYou').length;
    view.badge = n ? { value: n, tooltip: `${n} need${n === 1 ? 's' : ''} you` } : undefined;
  };

  // Small label next to the section title, like Timeline's "Workspace":
  // which sessions are shown, and how many are hidden.
  const updateDescription = () => {
    const all = vscode.workspace.getConfiguration('agenttop').get<string>('show', 'thisWindow') === 'all';
    const parts = [all ? 'All windows' : 'This window'];
    const hiddenCount = store.getHiddenSessions().length;
    if (hiddenCount) parts.push(`${hiddenCount} hidden`);
    // Make fake mode obvious, so it's never mistaken for real sessions
    // (except in the "screenshot demo" launch config).
    if (process.env.AGENTTOP_SESSIONS_DIR && !process.env.AGENTTOP_DEMO) parts.unshift('Fake sessions');
    view.description = parts.join(' · ');
    vscode.commands.executeCommand('setContext', 'agenttop.hasHidden', hiddenCount > 0);
  };

  const onStoreChange = () => {
    updateBadge();
    updateDescription();
  };
  store.onDidChange(onStoreChange);
  onStoreChange();

  // Remembered as a "context key" so package.json can show "Set up" or
  // "Remove" in the ⋯ menu, whichever applies.
  const updateTrackingKey = () =>
    vscode.commands.executeCommand('setContext', 'agenttop.trackingOn', isTrackingSetUp());
  updateTrackingKey();
  // If tracking is on, make sure the installed hook script is this version's.
  if (isTrackingSetUp()) refreshInstalledScript(context);

  // "Next session that needs me": each press jumps to the next waiting chat,
  // starting with the one that has waited longest.
  let lastJumped: string | undefined;
  const nextNeedsYou = async () => {
    const waiting = needsYouLongestFirst(store.getSessions());
    if (!waiting.length) {
      vscode.window.setStatusBarMessage('$(check) No Claude sessions need you', 3000);
      return;
    }
    const i = waiting.findIndex((s) => s.sessionId === lastJumped);
    const next = waiting[(i + 1) % waiting.length];
    lastJumped = next.sessionId;
    await openClaudeSession(next);
  };

  const setShow = (value: 'all' | 'thisWindow') =>
    vscode.workspace.getConfiguration('agenttop').update('show', value, vscode.ConfigurationTarget.Global);

  // Commands get either a list row (right-click menu, row buttons) or an id
  // (links in hover cards). This finds the session either way.
  const sessionFrom = (arg: Node | string | undefined) => {
    const id = typeof arg === 'string' ? arg : arg?.session.sessionId;
    return [...store.getSessions(), ...store.getHiddenSessions()].find((s) => s.sessionId === id);
  };

  // "Show Hidden Sessions": pick which ones to bring back.
  const showHidden = async () => {
    const list = store.getHiddenSessions();
    if (!list.length) {
      vscode.window.showInformationMessage('agenttop: no hidden sessions.');
      return;
    }
    const picked = await vscode.window.showQuickPick(
      list.map((s) => ({ label: s.title || s.lastPrompt || 'New chat', description: s.cwd, id: s.sessionId, picked: true })),
      { canPickMany: true, title: 'Show hidden sessions again', placeHolder: 'Choose the sessions to bring back' },
    );
    if (picked?.length) {
      hidden.show(picked.map((p) => p.id));
      store.refresh(true);
    }
  };

  // Screenshot demo only (launch config "Run agenttop (screenshot demo)"):
  // arrange the window so screenshots can be taken without clicking around.
  if (process.env.AGENTTOP_DEMO) {
    setTimeout(async () => {
      // Hide the other Explorer sections so the list has the whole sidebar.
      for (const id of ['workbench.explorer.fileView', 'outline', 'timeline']) {
        await vscode.commands.executeCommand(`${id}.toggleVisibility`).then(undefined, () => undefined);
      }
      await vscode.commands.executeCommand('agenttop.sessions.focus');
      const expand = process.env.AGENTTOP_DEMO_EXPAND; // a session id to show expanded
      const node = expand ? tree.nodeFor(expand) : undefined;
      if (node) await view.reveal(node, { expand: true, select: false, focus: false });
    }, 2000);
  }

  context.subscriptions.push(
    store,
    statusBar,
    tree,
    view,
    vscode.commands.registerCommand(OPEN_COMMAND, (arg: Node | string) => {
      const session = sessionFrom(arg);
      if (session) openClaudeSession(session);
    }),
    // Title bar buttons (see "menus" > "view/title" in package.json).
    vscode.commands.registerCommand('agenttop.refresh', () => store.refresh(true)),
    vscode.commands.registerCommand('agenttop.showThisWindow', () => setShow('thisWindow')),
    vscode.commands.registerCommand('agenttop.showAllWindows', () => setShow('all')),
    vscode.commands.registerCommand('agenttop.showHidden', showHidden),
    vscode.commands.registerCommand(HIDE_COMMAND, (arg: Node | string) => {
      const session = sessionFrom(arg);
      if (!session) return;
      hidden.hide(session);
      store.refresh(true);
      vscode.window.setStatusBarMessage('$(eye-closed) Hidden. It comes back when it needs you or gets a new prompt.', 4000);
    }),
    vscode.commands.registerCommand('agenttop.openSettings', () =>
      vscode.commands.executeCommand('workbench.action.openSettings', `@ext:${context.extension.id}`),
    ),
    vscode.commands.registerCommand('agenttop.nextNeedsYou', nextNeedsYou),
    // From the right-click menu (gets the row) or the card's link (gets [sessionId, index]).
    vscode.commands.registerCommand(COPY_PROMPT_COMMAND, async (arg: Node | string, index?: number) => {
      const text =
        typeof arg === 'string'
          ? sessionFrom(arg)?.prompts?.[index ?? -1]?.text
          : arg?.kind === 'prompt'
            ? arg.prompt.text
            : undefined;
      if (text === undefined) return;
      await vscode.env.clipboard.writeText(text);
      vscode.window.setStatusBarMessage('$(copy) Prompt copied', 2000);
    }),
    vscode.commands.registerCommand(COPY_ID_COMMAND, async (id: string) => {
      if (typeof id !== 'string') return;
      await vscode.env.clipboard.writeText(id);
      vscode.window.setStatusBarMessage('$(copy) Session ID copied', 2000);
    }),
    vscode.commands.registerCommand('agenttop.checkSetup', () => checkSetup(context)),
    vscode.commands.registerCommand('agenttop.setUpTracking', async () => {
      await setUpTracking(context);
      updateTrackingKey();
    }),
    vscode.commands.registerCommand('agenttop.removeTracking', async () => {
      await removeTracking();
      updateTrackingKey();
    }),
    vscode.workspace.onDidChangeConfiguration((e) => e.affectsConfiguration('agenttop.show') && updateDescription()),
  );
}

// Everything in context.subscriptions is cleaned up automatically.
export function deactivate() {}
