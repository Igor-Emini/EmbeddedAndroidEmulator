import * as vscode from 'vscode';
import type { DeviceTreeItem } from '../tree/devices_tree_provider.js';

export function registerDockCommand(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.commands.registerCommand(
      'dockedEmulators.dockDevice',
      (_item?: DeviceTreeItem) => {
        void vscode.window.showInformationMessage('Dock device — coming in Phase 2.');
      },
    ),
  );
}
