import * as vscode from 'vscode';

export interface Logger {
  info(message: string): void;
  warn(message: string): void;
  error(message: string, error?: unknown): void;
  dispose(): void;
}

export class OutputChannelLogger implements Logger {
  private readonly _channel: vscode.OutputChannel;

  constructor(channelName: string) {
    this._channel = vscode.window.createOutputChannel(channelName);
  }

  info(message: string): void {
    this._channel.appendLine(`[INFO]  ${message}`);
  }

  warn(message: string): void {
    this._channel.appendLine(`[WARN]  ${message}`);
  }

  error(message: string, error?: unknown): void {
    const detail = error instanceof Error ? ` — ${error.message}` : '';
    this._channel.appendLine(`[ERROR] ${message}${detail}`);
  }

  dispose(): void {
    this._channel.dispose();
  }
}
