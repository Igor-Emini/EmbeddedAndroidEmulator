import * as vscode from 'vscode';
import { OutputChannelLogger } from './data/shared/logger.js';
import { createContainer } from './di/container.js';
import { registerStartCommand } from './presentation/commands/start_command.js';
import { registerStopCommand } from './presentation/commands/stop_command.js';
import { registerDockCommand } from './presentation/commands/dock_command.js';

export function activate(context: vscode.ExtensionContext): void {
  const logger = new OutputChannelLogger('Docked Emulators');
  context.subscriptions.push(logger);

  const container = createContainer(logger);

  context.subscriptions.push(
    vscode.window.registerTreeDataProvider(
      'dockedEmulators.devices',
      container.devicesTreeProvider,
    ),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('dockedEmulators.refreshDevices', () => {
      container.devicesTreeProvider.refresh();
    }),
  );

  registerStartCommand(context);
  registerStopCommand(context);
  registerDockCommand(context);

  logger.info('Docked Emulators extension activated.');
}

export function deactivate(): void {
  // VSCode disposes all context.subscriptions automatically.
}
