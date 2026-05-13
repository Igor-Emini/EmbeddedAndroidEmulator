import { DevicesTreeProvider } from '../presentation/tree/devices_tree_provider.js';
import type { Logger } from '../data/shared/logger.js';

export interface Container {
  readonly devicesTreeProvider: DevicesTreeProvider;
}

export function createContainer(_logger: Logger): Container {
  const devicesTreeProvider = new DevicesTreeProvider();

  return {
    devicesTreeProvider,
  };
}
