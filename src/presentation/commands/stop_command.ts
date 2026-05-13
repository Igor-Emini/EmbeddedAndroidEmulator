import * as vscode from 'vscode';
import type { DeviceTreeItem } from '../tree/devices_tree_provider.js';

export function registerStopCommand(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.commands.registerCommand(
      'dockedEmulators.stopDevice',
      (_item?: DeviceTreeItem) => {
        void vscode.window.showInformationMessage('Stop device — coming in Phase 1.');
      },
    ),
  );
}
