// A tiny stand-in for the "vscode" module, used only by the tests.
// The real one exists only inside the editor; our pure helpers import a few
// things from it (e.g. the editor's language for formatting dates), so the
// test build swaps "vscode" for this file (see the "test" script in package.json).

export const env = { language: 'en-US' };

export const workspace = {
  getConfiguration: () => ({ get: <T>(_key: string, fallback?: T) => fallback }),
  workspaceFolders: undefined as undefined | { uri: { fsPath: string } }[],
};

export class ThemeColor {
  constructor(public id: string) {}
}

export class ThemeIcon {
  constructor(public id: string, public color?: ThemeColor) {}
}

export const Uri = {
  file: (p: string) => ({ fsPath: p, toString: () => 'file://' + p }),
};
