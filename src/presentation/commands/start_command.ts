import * as vscode from 'vscode';
import type { DeviceTreeItem } from '../tree/devices_tree_provider.js';

export function registerStartCommand(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.commands.registerCommand(
      'dockedEmulators.startDevice',
      (_item?: DeviceTreeItem) => {
        void vscode.window.showInformationMessage('Start device — coming in Phase 1.');
      },
    ),
  );
}
