import type { Device } from '../entities/device.js';
import type { DeviceRepository } from '../repositories/device_repository.js';

export class ListDevices {
  constructor(private readonly _repository: DeviceRepository) {}

  execute(): Promise<ReadonlyArray<Device>> {
    return this._repository.listDevices();
  }
}
