import * as vscode from 'vscode';
import type { Device } from '../../domain/entities/device.js';

export class DeviceTreeItem extends vscode.TreeItem {
  constructor(readonly device: Device) {
    super(device.name, vscode.TreeItemCollapsibleState.None);
    this.description = `${device.kind} · ${device.state}`;
    this.contextValue = `device.${device.state}`;
    this.iconPath = new vscode.ThemeIcon(
      device.kind === 'android' ? 'device-mobile' : 'vm',
    );
    this.tooltip = `${device.name} (${device.id})`;
  }
}

export class DevicesTreeProvider
  implements vscode.TreeDataProvider<DeviceTreeItem>
{
  private readonly _onDidChangeTreeData =
    new vscode.EventEmitter<DeviceTreeItem | undefined | null | void>();

  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  private _devices: ReadonlyArray<Device> = [
    {
      id: 'fake-avd-1',
      name: 'Pixel 7 API 34 (stub)',
      kind: 'android',
      state: 'stopped',
      apiLevel: 34,
    },
  ];

  refresh(): void {
    this._onDidChangeTreeData.fire();
  }

  getTreeItem(element: DeviceTreeItem): vscode.TreeItem {
    return element;
  }

  getChildren(_element?: DeviceTreeItem): vscode.ProviderResult<DeviceTreeItem[]> {
    if (_element !== undefined) {
      return [];
    }
    return this._devices.map((device) => new DeviceTreeItem(device));
  }
}
